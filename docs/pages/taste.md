# Taste Coach Page Requirements

Last updated: 2026-12-01

## Page identity

- Public route: `taste.html`
- Product role: an AI design reviewer that critiques a visitor's UI screenshot and answers follow-up questions, to train the visitor's own eye for UI quality
- Canonical runtime: `src/features/taste/taste.js`
- Main styles: `src/features/taste/taste.css`
- Server function: `api/design-critique.js` (Vercel serverless function, `POST /api/design-critique`, DeepSeek chat completions with image input); shared DeepSeek helpers in `api/_lib/deepseek.js`; screenshot downscaling in `src/core/media/screenshot.js` (shared with the Design arena)

## Page goal

Help visitors improve their UI taste by reviewing real screens the way a senior designer would: name what works, what doesn't, the principle behind it and a concrete fix, then let them ask why until it clicks.

## Core user task

A visitor should be able to:

1. Upload, paste or drop a UI screenshot, or pick one of three Library samples, and optionally say what the product is and what bothers them.
2. Read a structured review: overall score, six dimension scores, strengths, the issues to fix first and a practice exercise.
3. Follow a link from an issue to the matching UI Dictionary term.
4. Ask follow-up questions, by typing or by clicking a suggested question.
5. Review another screenshot in the same thread, or start a new review.

## Core functions

- Review (`mode: "review"`): the model returns JSON (DeepSeek JSON output) with `screen`, `summary`, `overall` (0–100), `scores` (hierarchy, spacing, typography, color, alignment, consistency; 1–10 with a note), `strengths` (2–3), `issues` (3–6, most impactful first, each with severity, dimension, where, why, fix and an optional UI Dictionary term id), `exercise` (title and 2–4 steps) and `questions` (3). The page parses and normalizes it, so unknown dimensions, severities or terms are dropped rather than shown.
- While a review streams, a checklist of six review steps advances with the received length.
- Follow-up (`mode: "ask"`): the latest review's screenshot, context and JSON plus the earlier questions and answers of that review (up to 12 messages) are sent with the new question; the answer streams in as short text (paragraphs, lists, bold) rendered from escaped text.
- Issue links go to `vocabulary.html?term=<id>`; term names come from the UI Dictionary data, loaded only when a review is shown.
- Issue cards are plain white with a number; severity is a small colored dot and the fix sits in a soft neutral panel.
- Copy the review as plain text; enlarge the screenshot in a dialog.
- Composer: Enter sends, Shift+Enter adds a line, never while an IME is composing; the send button stops a running reply. With a screenshot attached, sending starts a review (the text becomes context); without one, the text is a question about the latest review.
- Bilingual UI through the global language switch; reviews and answers are written in the current language.

## Information structure

1. Empty state: kicker, title, lead, the six dimension names, the composer with a large screenshot drop target, privacy note, Library samples
2. Chat state: a sticky bar with the page name and New review; the thread of turns (screenshot or question on the right, review card or answer under the ONDesign avatar); the composer pinned to the bottom
3. Screenshot dialog

## Interaction rules

- The thread lives in the tab's `sessionStorage` (`ondesign-taste-session`); when storage is full, older screenshots are dropped first, then older turns. A reload turns an interrupted reply into a retryable error.
- Failed or unparseable replies show the reason and a retry button (also for a missing or rejected API key, which can be fixed later).
- A non-UI image gets the model's explanation instead of a review.
- Respect `prefers-reduced-motion`: no pulsing indicators, instant scrolling.

## Server contract

- DeepSeek `deepseek-flash` (or `DEEPSEEK_MODEL`), `thinking: { type: "disabled" }`, `stream: true`. Review: `response_format: { type: "json_object" }`, `temperature: 0.4`, `max_tokens: 6000`. Ask: `temperature: 0.6`, `max_tokens: 2500`. Replies end with the trailer `<!--coach:done|length|…-->`.
- The system prompt lists the UI Dictionary term ids (imported from `src/features/vocabulary/data/index.js`) so issues can only point at existing terms.
- Guards (shared with the arena): POST only, same origin, `DEEPSEEK_API_KEY` required, a best-effort 30 requests per 10 minutes per visitor and function instance; screenshot as a PNG/JPEG/WebP/GIF data URL up to 3.5M characters; context and question up to 1,500 characters; review JSON up to 20,000; up to 12 history messages of up to 6,000 characters.

## Keep

- Specific, located, actionable feedback with the principle behind it.
- Links into the UI Dictionary and the practice exercise: the page teaches, not just grades.
- Screenshots and conversations stay in the tab; the server only forwards them.

## Remove / avoid

- Storing screenshots or conversations on the server.
- Rendering model output as HTML; everything is escaped first.
- Generic praise or unlocated advice in the prompt contract.
- Generating redesigns here; generating designs belongs to the Design arena.

## Modification boundary

The coach reviews and teaches. Generating designs belongs to the Design arena, explaining terms to the UI Dictionary, and browsing cases to the Library. When the coach's data handling or model provider changes, update the privacy page and `docs/pages/privacy.md` in the same change.
