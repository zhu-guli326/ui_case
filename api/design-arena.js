// ONDesign design arena (Vercel serverless function, POST /api/design-arena).
//
// One request generates ONE design in ONE design system; the arena page sends
// three requests in parallel (Material 3, Ant Design, shadcn/ui) so each column
// streams in on its own. The model is DeepSeek's OpenAI-compatible chat API; the
// reply is a single self-contained HTML document, streamed to the browser as
// plain text while it is generated.
//
// Needs DEEPSEEK_API_KEY in the deployment environment (never in the code or the
// browser). DEEPSEEK_MODEL optionally overrides the model (default deepseek-flash,
// DeepSeek-V4.1-Flash; deepseek-v4-pro is the other current model);
// DEEPSEEK_BASE_URL overrides the API host (default https://api.deepseek.com).
export const config = { maxDuration: 300 };

const MAX_PROMPT_CHARS = 1500;
const MAX_FEEDBACK = 8;
const MAX_BASE_CHARS = 60000;
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, max: 30 };

// Compact, public-guideline summaries. They describe the visual language the
// model must follow; they are not the systems' own code or assets.
export const DESIGN_SYSTEMS = {
  material3: {
    name: "Google Material Design 3",
    spec: `Material Design 3 (baseline theme).
Color roles: primary #6750A4, on-primary #FFFFFF, primary-container #EADDFF, on-primary-container #21005D, secondary #625B71, secondary-container #E8DEF8, tertiary #7D5260, surface #FEF7FF, surface-container-low #F7F2FA, surface-container #F3EDF7, surface-container-high #ECE6F0, on-surface #1D1B20, on-surface-variant #49454F, outline #79747E, outline-variant #CAC4D0, error #B3261E.
Type: Roboto (load from Google Fonts). Display small 36/44, headline medium 28/36, headline small 24/32, title large 22/28, title medium 16/24 weight 500, body large 16/24, body medium 14/20, label large 14/20 weight 500.
Shape: extra-small 4px, small 8px, medium 12px (cards), large 16px (FAB, sheets), extra-large 28px (dialogs), full (buttons, chips are 8px).
Elevation is shown mainly with tonal surface containers, with soft shadows only on raised elements.
Components: filled / tonal / outlined / text buttons 40px tall with full-pill radius and 24px side padding; FAB 56px with 16px radius; top app bar; navigation bar 80px tall with pill-shaped active indicator, or navigation rail on wide screens; cards (elevated, filled, outlined) with 12px radius; filled or outlined text fields 56px tall; assist / filter chips 32px tall with 8px radius; lists with 56–72px rows; Material Symbols-like icons drawn with simple inline SVG.`,
  },
  antd: {
    name: "Ant Design 5",
    spec: `Ant Design 5 (default theme).
Color: primary #1677FF (hover #4096FF, active #0958D9), success #52C41A, warning #FAAD14, error #FF4D4F, text rgba(0,0,0,0.88), secondary text rgba(0,0,0,0.65), tertiary text rgba(0,0,0,0.45), border #D9D9D9, split line #F0F0F0, layout background #F5F5F5, container #FFFFFF, fill #F5F5F5.
Type: system font stack -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif. Base 14px with line height 1.5715; headings 38 / 30 / 24 / 20 / 16px, weight 600.
Size and shape: control heights 32px (small 24px, large 40px); border radius 6px (small 4px, large 8px); 8px spacing grid; subtle shadows (0 1px 2px rgba(0,0,0,0.03), 0 1px 6px -1px rgba(0,0,0,0.02)).
Layout and components: enterprise layout with a dark or light Sider menu and a Header, breadcrumb, page header with title and actions; Card with a title bar and 8px radius; primary / default / dashed / text / link buttons; Table with a light header row (#FAFAFA) and row hover; Form with labels above or to the left; Input, Select, DatePicker look; Tag, Badge, Statistic, Steps, Tabs with an underline ink bar, Pagination; outline icons drawn with simple inline SVG.`,
  },
  shadcn: {
    name: "shadcn/ui",
    spec: `shadcn/ui (default neutral / zinc theme).
Color: background #FFFFFF, foreground #09090B, card #FFFFFF, muted #F4F4F5, muted-foreground #71717A, accent #F4F4F5, border and input #E4E4E7, primary #18181B, primary-foreground #FAFAFA, secondary #F4F4F5, secondary-foreground #18181B, destructive #EF4444, ring #A1A1AA. Mostly monochrome; color comes from content (charts, avatars, status dots).
Type: Inter or Geist (load Inter from Google Fonts). text-sm 14px for most UI, text-xs 12px for meta, headings with tight tracking (-0.02em): 30px / 24px / 20px, weight 600.
Size and shape: radius 0.5rem (8px) for controls, 0.75rem (12px) for cards; buttons 36px tall (h-9) with 16px padding; inputs 36px tall with a 1px border; shadow-sm on cards; generous whitespace with 16px / 24px padding.
Components: Card (header with title and muted description, content, footer); Button variants default (black), secondary (zinc), outline, ghost, link; Input, Label, Select, Switch, Checkbox; Tabs as a muted pill track with a white active tab; Badge; Table with muted header text and hairline rows; Avatar; Separator; dropdown and command-palette look; lucide-style outline icons drawn with simple inline SVG.`,
  },
};

const SYSTEM_PROMPT = `You are a senior product designer and front-end engineer working in the ONDesign design arena.
You produce ONE complete, self-contained HTML document for the screen the user describes, strictly in the design system given below.

Output rules:
- Reply with the HTML document only: start with <!doctype html> and end with </html>. No markdown fences, no explanation.
- All CSS goes in one <style> element. Do not include any <script>; the preview runs without JavaScript, so use CSS for hover and focus states.
- You may load only Google Fonts with a <link> tag. No other external files, no images from the web: draw imagery with CSS gradients, shapes or inline SVG.
- Use realistic content in the user's language (Chinese or English as stated). No lorem ipsum.
- Make it responsive: it must look right at 390px and at 1280px wide, without horizontal scrolling.
- Keep it focused: one screen, at most about 350 lines.
- Follow the design system's colors, type, shapes and components exactly; it should be recognizable as that system at a glance.`;

const hits = new Map();
function rateLimited(key) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((time) => now - time < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > RATE_LIMIT.max;
}
const clientKey = (req) => String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket?.remoteAddress || "unknown";
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}

// Returns { systemId, messages } for DeepSeek, or a string error code.
export function buildRequest(body) {
  const systemId = body?.system;
  const system = DESIGN_SYSTEMS[systemId];
  if (!system) return "unknown_system";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) return "missing_prompt";
  if (prompt.length > MAX_PROMPT_CHARS) return "prompt_too_long";
  const feedback = Array.isArray(body.feedback) ? body.feedback.filter((item) => typeof item === "string" && item.trim()) : [];
  if (feedback.length > MAX_FEEDBACK) return "too_many_rounds";
  if (feedback.some((item) => item.length > MAX_PROMPT_CHARS)) return "prompt_too_long";
  const base = typeof body.base === "string" ? body.base : "";
  if (base.length > MAX_BASE_CHARS) return "base_too_long";
  const language = body.language === "en" ? "English" : "Simplified Chinese";

  let task = `Design system: ${system.name}\n\n${system.spec}\n\nContent language: ${language}.\n\nThe screen to design:\n${prompt}`;
  if (feedback.length) task += `\n\nChanges the user asked for, oldest first (apply all of them, the latest wins on conflicts):\n${feedback.map((item, index) => `${index + 1}. ${item}`).join("\n")}`;
  if (base) {
    const baseSystem = DESIGN_SYSTEMS[body.baseSystem]?.name || "another design system";
    task += `\n\nThe user picked this design (made in ${baseSystem}) as the best so far. Keep its structure, sections and content, apply the changes above, and restyle it completely in ${system.name}:\n${base}`;
  }
  return {
    systemId,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: task },
    ],
  };
}

// Strip anything before <!doctype / <html and drop script elements, as defense
// in depth: the page also renders designs in a sandboxed iframe without scripts.
export function cleanHtml(text) {
  const start = text.search(/<!doctype html|<html/i);
  let html = start >= 0 ? text.slice(start) : text;
  const end = html.toLowerCase().lastIndexOf("</html>");
  if (end >= 0) html = html.slice(0, end + "</html>".length);
  return html.replace(/<script\b[\s\S]*?<\/script\s*>/gi, "").replace(/```/g, "");
}

let fetchImpl = (...args) => fetch(...args);
export function setFetchForTesting(fn) { fetchImpl = fn; }

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  if (!sameOrigin(req)) return res.status(403).json({ error: "forbidden_origin" });
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "not_configured" });
  if (rateLimited(clientKey(req))) return res.status(429).json({ error: "rate_limited" });

  const body = typeof req.body === "string" ? safeJson(req.body) : req.body;
  const request = buildRequest(body);
  if (typeof request === "string") return res.status(400).json({ error: request });

  let upstream;
  try {
    upstream = await fetchImpl(`${(process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
        messages: request.messages,
        // Thinking is on by default; turning it off makes the HTML start streaming
        // at once (and temperature only applies in non-thinking mode).
        thinking: { type: "disabled" },
        temperature: 0.7,
        max_tokens: 8000,
        stream: true,
      }),
    });
  } catch (error) {
    console.error("design-arena: DeepSeek unreachable:", error?.message);
    return res.status(502).json({ error: "upstream_unreachable" });
  }
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => "");
    console.error(`design-arena: DeepSeek ${upstream.status}:`, detail.slice(0, 300));
    const code = upstream.status === 401 || upstream.status === 403 ? "invalid_key"
      : upstream.status === 402 ? "out_of_credit"
      : upstream.status === 429 ? "busy"
      : "upstream_error";
    return res.status(upstream.status === 429 ? 429 : 502).json({ error: code });
  }

  // Relay the generated text as it arrives. DeepSeek streams OpenAI-style SSE:
  // "data: {json}" lines whose choices[0].delta.content holds the next text,
  // ending with "data: [DONE]".
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("X-Accel-Buffering", "no");
  const decoder = new TextDecoder();
  let buffer = "";
  let finishReason = null;
  try {
    for await (const chunk of upstream.body) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (!data || data === "[DONE]") continue;
        const event = safeJson(data);
        const choice = event?.choices?.[0];
        if (choice?.delta?.content) res.write(choice.delta.content);
        if (choice?.finish_reason) finishReason = choice.finish_reason;
      }
    }
  } catch (error) {
    console.error("design-arena: stream interrupted:", error?.message);
    finishReason = "interrupted";
  }
  // A trailer the page reads to tell a finished design from a cut-off one.
  res.end(`\n<!--arena:${finishReason === "stop" ? "done" : finishReason || "done"}-->`);
  return undefined;
}

function safeJson(value) {
  try { return JSON.parse(value); } catch { return null; }
}
