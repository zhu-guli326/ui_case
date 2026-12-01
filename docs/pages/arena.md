# Design Arena Page Requirements

Last updated: 2026-12-01

## Page identity

- Public route: `arena.html`
- Product role: let the visitor choose 1 to 3 design systems, generate one requested screen in each side by side, let them pick one, and refine every column from the pick
- Canonical runtime: `src/features/arena/arena.js`
- Main styles: `src/features/arena/arena.css`
- Server function: `api/design-arena.js` (Vercel serverless function, `POST /api/design-arena`, DeepSeek chat completions); `scripts/serve_site.mjs` runs it locally for `npm run dev`

## Page goal

Let a visitor see how the same screen looks in Google Material 3, Ant Design and shadcn/ui, choose the direction that fits, and converge on a design by giving feedback, ending with HTML they can copy or download.

## Core user task

A visitor should be able to:

1. Describe a screen in a sentence, or start from an example.
2. Choose 1 to 3 design systems to compare (default: Material 3, Ant Design, shadcn/ui), then watch one version per system generate at the same time.
3. Enlarge, copy or download any version.
4. Pick the closest version, describe changes, and get new versions in the same systems based on the pick.
5. Move between earlier rounds.

## Core functions

- Design-system picker before the prompt: 8 systems (`material3`, `antd`, `shadcn`, `apple`, `fluent`, `carbon`, `chakra`, `elementplus`), each a toggle card with swatches, maker and a one-line description. At least 1 and at most 3 can be selected; a 4th pick is refused with a hint. Selection keeps catalog order and is saved in `sessionStorage` (`ondesign-arena-systems`).
- One parallel generation per selected system each round, each streamed into its own column; the grid uses as many columns as systems (`--arena-cols`).
- Per-column status (waiting, generating with a live character count, done, cut off, failed) and retry for a failed or cut-off column.
- Pick, enlarge (390 / 768 / 1280 px preview widths), copy code, and download HTML for each design.
- Refinement rounds: the next round sends the original prompt, every piece of feedback so far, and the picked design's HTML with its system; every column of that round regenerates in its own system (a round keeps the systems it started with).
- Round tabs to review earlier rounds; picking and refining happen only in the latest round.
- Up to 9 rounds per request; "New request" starts over.
- Bilingual UI through the global language switch; designs are generated in the current language.

## Information structure

1. Hero: kicker, title, one-sentence explanation
2. Prompt composer with example chips, the generate action and the privacy note
3. Stage (after the first generation): round title and brief, round tabs, one design column per chosen system, then the refine composer
4. Enlarged preview dialog

## Interaction rules

- Generated designs render only in `iframe sandbox=""` (no scripts, no same-origin access). The server and the page both strip `<script>` elements; the model is told to use CSS only.
- The model may load Google Fonts and nothing else external; imagery is CSS or inline SVG.
- Preview frames repaint about every 0.7 s while text streams, and once when a column finishes.
- A trailer comment `<!--arena:done|length|…-->` tells the page whether a design finished or was cut off; the page removes it from the HTML.
- The session (all rounds and designs) lives in the tab's `sessionStorage` (`ondesign-arena-session`), and the system choice in `ondesign-arena-systems`; a reload marks interrupted columns as cut off or failed so they can be retried.
- Cmd/Ctrl+Enter submits either composer.
- Without the server function or API key the columns explain that the arena is not switched on; when DeepSeek rejects the key (401/403) they say the key was rejected. Neither offers a retry.
- Respect `prefers-reduced-motion`: scrolling to the stage is instant.

## Server contract

- DeepSeek OpenAI-compatible chat completions at `${DEEPSEEK_BASE_URL || "https://api.deepseek.com"}/chat/completions`, model `DEEPSEEK_MODEL || "deepseek-flash"` (DeepSeek-V4.1-Flash), `thinking: { type: "disabled" }` so the HTML streams immediately, `stream: true`, `max_tokens: 16000` (the 8K default cut long designs off), `temperature: 0.7`.
- `DEEPSEEK_API_KEY` must be set in the deployment environment; it never appears in code, the repository or the browser.
- The request names one design system; the server adds that system's public-guideline summary (colors, type, shape, components) to the prompt.
- Guards: POST only, same origin, prompt and each feedback up to 1,500 characters, up to 8 feedback entries, picked design up to 60,000 characters, and a best-effort per-visitor limit of 30 requests per 10 minutes (per function instance — add a platform rate-limit rule for real protection).
- `maxDuration` is 300 s for long generations, which needs Vercel Fluid compute or a plan that allows it.

## Keep

- The chosen systems side by side and the pick-then-regenerate loop.
- Sandboxed previews without scripts.
- Copy and download of the generated HTML.
- The privacy note in the composer.

## Remove / avoid

- Executing generated scripts or giving previews same-origin access.
- Putting the API key in the code, the repository or the browser.
- Storing visitors' prompts or designs on the server.
- Claiming the designs are official Google, Ant Group or shadcn work; they are generated in the style of the public guidelines.
- Recreating the Library, Vocabulary or Skills browsing inside this page.

## Modification boundary

The arena generates and compares designs. Browsing real cases belongs to the Library, explaining UI terms to Vocabulary, and configuring a Design DNA to the Launcher. When the arena's data handling or model provider changes, update the privacy page and `docs/pages/privacy.md` in the same change.
