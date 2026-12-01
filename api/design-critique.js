// ONDesign taste coach (Vercel serverless function, POST /api/design-critique).
//
// Two modes, both streamed to the browser as plain text:
// - "review": the visitor's UI screenshot (+ optional context) → one JSON
//   review: overall score, six dimension scores, strengths, issues with fixes
//   and UI Dictionary terms, a practice exercise and follow-up questions.
// - "ask": a follow-up question about that screenshot, answered in short
//   plain text, grounded in the earlier review and conversation.
// The model is DeepSeek's chat API (deepseek-flash reads images). DeepSeek
// access, guards and streaming live in api/_lib/deepseek.js.
import { createRateLimiter, guard, readImage, streamCompletion } from "./_lib/deepseek.js";
import { vocabularyEntries } from "../src/features/vocabulary/data/index.js";

export { setFetchForTesting } from "./_lib/deepseek.js";

export const config = { maxDuration: 120 };

const MAX_TEXT_CHARS = 1500;
const MAX_REVIEW_CHARS = 20000;
const MAX_HISTORY = 12;
const MAX_HISTORY_CHARS = 6000;
const rateLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });

export const DIMENSIONS = ["hierarchy", "spacing", "typography", "color", "alignment", "consistency"];

// The issues may point to a UI Dictionary term; the page links it to
// vocabulary.html?term=<id>.
const TERMS = vocabularyEntries.map((entry) => `${entry.id}: ${entry.en || entry.name}`).join("\n");

const COACH = `You are ONDesign's taste coach: a senior product designer who reviews UI screenshots to help the person improve their own design taste, not just this one screen.
Be specific and honest, kind but never flattering. Point at concrete places on the screen ("the price row under the product title", "the bottom tab bar"). Make every fix actionable, with concrete values (px sizes, spacing steps, font weights, hex colors) when that helps. Explain the principle behind each point in a sentence or two so the person learns to see it next time.`;

const REVIEW_SHAPE = `{
  "screen": "what this screen is, in a few words",
  "summary": "two sentences: first impression and the single most important improvement",
  "overall": 72,
  "scores": [
    { "dimension": "hierarchy", "score": 7, "note": "one sentence" },
    { "dimension": "spacing", "score": 6, "note": "..." },
    { "dimension": "typography", "score": 8, "note": "..." },
    { "dimension": "color", "score": 7, "note": "..." },
    { "dimension": "alignment", "score": 6, "note": "..." },
    { "dimension": "consistency", "score": 8, "note": "..." }
  ],
  "strengths": ["short item", "short item"],
  "issues": [
    { "title": "short name of the problem", "dimension": "spacing", "severity": "high", "where": "where on the screen", "why": "the principle, one or two sentences", "fix": "the concrete change", "term": "card" }
  ],
  "exercise": { "title": "short name", "steps": ["step", "step", "step"] },
  "questions": ["a follow-up question the person might ask", "...", "..."]
}`;

function reviewPrompt(language) {
  return `${COACH}

Reply in ${language}, as a JSON object only, exactly in this shape:
${REVIEW_SHAPE}

Rules:
- "scores": exactly six entries, in this order: ${DIMENSIONS.join(", ")}. "score" is an integer from 1 to 10.
- "overall": an integer from 0 to 100 that agrees with the scores (about their average times ten, weighted toward what matters most on this screen).
- "strengths": 2 or 3 items.
- "issues": 3 to 6 items, the most impactful first. "severity" is "high", "medium" or "low"; "dimension" is one of the six; "term" is the id of the most relevant UI Dictionary term below, or "" if none fits.
- "exercise": one short practice that trains the eye on the biggest weakness, 2 to 4 steps.
- "questions": 3 questions, written the way the person would ask them.
- Inside text values never use straight double quotes; quote on-screen labels with 「」 (Chinese) or ‘’ (English) instead.
- If the image is not a user interface, set "overall" to 0 and "issues" to [] and say so in "summary".

UI Dictionary terms (id: name):
${TERMS}`;
}

function askPrompt(language, review) {
  return `${COACH}

You already reviewed the person's screenshot. Your review, as JSON:
${review || "(not available)"}

Now answer their follow-up questions about this screen or about design taste in general. Refer to places on the screen and give concrete values. Keep each answer under about 200 words unless they ask for more. Use short paragraphs and "- " bullet lists; you may use **bold**. No headings, tables or code unless they ask. Reply in ${language}.`;
}

const text = (value) => (typeof value === "string" ? value.trim() : "");

// Returns { mode, messages, options } for DeepSeek, or a string error code.
export function buildRequest(body) {
  const mode = body?.mode === "ask" ? "ask" : body?.mode === "review" ? "review" : "";
  if (!mode) return "unknown_mode";
  const language = body.language === "en" ? "English" : "Simplified Chinese";
  const image = readImage(body.image);
  if (image.startsWith("!")) return image.slice(1);
  const context = text(body.context);
  if (context.length > MAX_TEXT_CHARS) return "prompt_too_long";
  const firstTurn = (intro) => {
    const words = `${intro}${context ? `\n\nAbout this screen: ${context}` : ""}`;
    return { role: "user", content: image ? [{ type: "text", text: words }, { type: "image_url", image_url: { url: image } }] : words };
  };

  if (mode === "review") {
    if (!image) return "missing_image";
    return {
      mode,
      messages: [{ role: "system", content: reviewPrompt(language) }, firstTurn("Please review this UI screenshot and reply with the JSON review.")],
      options: { response_format: { type: "json_object" }, temperature: 0.4, max_tokens: 6000 },
    };
  }

  const question = text(body.question);
  if (!question) return "missing_question";
  if (question.length > MAX_TEXT_CHARS) return "prompt_too_long";
  const review = typeof body.review === "string" ? body.review : "";
  if (review.length > MAX_REVIEW_CHARS) return "review_too_long";
  const history = Array.isArray(body.history) ? body.history : [];
  if (history.length > MAX_HISTORY) return "too_many_rounds";
  const turns = [];
  for (const item of history) {
    const role = item?.role === "assistant" ? "assistant" : item?.role === "user" ? "user" : "";
    const content = text(item?.content);
    if (!role || !content) continue;
    if (content.length > MAX_HISTORY_CHARS) return "prompt_too_long";
    turns.push({ role, content });
  }
  return {
    mode,
    messages: [
      { role: "system", content: askPrompt(language, review) },
      firstTurn(image ? "This is the screenshot you reviewed." : "The screenshot is no longer attached; rely on your review."),
      { role: "assistant", content: "I have reviewed it. What would you like to know?" },
      ...turns,
      { role: "user", content: question },
    ],
    options: { temperature: 0.6, max_tokens: 2500 },
  };
}

export default async function handler(req, res) {
  const body = guard(req, res, rateLimited);
  if (!body) return undefined;
  const request = buildRequest(body);
  if (typeof request === "string") return res.status(400).json({ error: request });
  return streamCompletion(res, {
    label: "design-critique",
    tag: "coach",
    messages: request.messages,
    options: request.options,
  });
}
