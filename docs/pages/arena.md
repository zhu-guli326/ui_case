# Design Arena Page Requirements

Last updated: 2026-12-01

## Page identity

- Public route: `arena.html`
- Product role: a chat-style arena: the visitor describes a screen in text, a screenshot or both, gets one design per chosen design system (1 to 3) side by side, picks one and keeps refining it by replying
- Canonical runtime: `src/features/arena/arena.js`
- Main styles: `src/features/arena/arena.css`
- Server function: `api/design-arena.js` (Vercel serverless function, `POST /api/design-arena`, DeepSeek chat completions); `scripts/serve_site.mjs` runs it locally for `npm run dev`

## Page goal

Let a visitor see how the same screen looks in several of 18 design systems (from Material 3, iOS and Ant Design to TDesign, Arco, Semi, WeUI, Vant, HarmonyOS, Polaris, Primer, Atlassian and Bootstrap), choose the direction that fits, and converge on a design by chatting, ending with HTML they can copy or download.

## Core user task

A visitor should be able to:

1. Describe a screen in a sentence, start from a suggestion, or attach a screenshot (button, paste or drag and drop) to use as the reference.
2. Choose 1 to 3 design systems in the composer (default: Material 3, Ant Design, shadcn/ui), send, and watch one version per system generate at the same time.
3. Enlarge, copy or download any version.
4. Compare once, then focus: pick the best version ("Focus on this one") and reply with changes; from then on only that version continues, and every message improves its latest design.
5. Start a new design and come back to earlier conversations from the sidebar.

## Core functions

- Composer (rounded, ChatGPT-like): auto-growing text field; Enter sends, Shift+Enter adds a line, never while an IME is composing; attach button for a screenshot with a thumbnail and remove button; design-system menu; round send button that turns into a stop button while designs generate.
- Design-system menu: a pill showing the chosen systems' colors and names opens a popover with the 18 systems in three groups: International (`material3`, `fluent`, `carbon`, `shadcn`, `chakra`, `polaris`, `primer`, `atlassian`, `bootstrap`), China (`antd`, `elementplus`, `arco`, `tdesign`, `semi`) and Mobile (`apple`, shown as iOS / Apple HIG, `weui`, `vant`, `harmonyos`) as toggle cards with swatches, maker and a one-line description. At least 1 and at most 3; a 4th pick is refused with a hint. Selection keeps catalog order and is saved in `sessionStorage` (`ondesign-arena-systems`). Each message uses the systems chosen when it is sent.
- Generation-skills menu: a "Skills · n" pill beside the systems menu opens a popover of 7 toggle cards: motion, component states, micro-interactions, typography, layout & spacing, color, accessibility (ids `motion`, `components`, `delight`, `typography`, `layout`, `color`, `a11y`). Default: motion and component states. 0 to 4 at once; a 5th is refused with a hint. Saved in `sessionStorage` (`ondesign-arena-skills`). Each message (first design or change) sends the skills that were on when it was sent. Opening one menu closes the other; Escape and outside clicks close both.
- Screenshots are redrawn in the browser as a JPEG at most 1,600 px on the long side (smaller if needed to stay under about 3.4 MB as base64) and sent as an image input; files over 15 MB or that can't be decoded are refused with a message.
- Thread: the visitor's message on the right (screenshot thumbnail and text); the reply under an ONDesign avatar with one line of text and one card per system. Cards stream in parallel and show status (waiting, generating with a live character count, done, cut off, failed), retry for a failed or cut-off card, and icon tools for enlarge (390 / 768 / 1280 px), copy code and download HTML.
- A request that names the kind of screen switches Web / Phone to match before sending (web words: 网页, 网站, 官网, 落地页, 后台, 仪表盘, web, website, landing, dashboard…; phone words: 手机, 移动端, 小程序, app, iOS, Android…; mixed or neutral requests keep the switch) and a toast says so.
- Web / Phone switch in the composer (default Web, saved in `sessionStorage` as `ondesign-arena-device`, stored with each round). The request sends `device`; the server tells the model to design a 1280px desktop website (top nav or sidebar, multi-column, still adapting to 390px; Apple HIG in its web/macOS look) or a 390px phone app screen. Web rounds show one big preview at the full thread width (taller frame, about 80–95% of real size on desktop) with a row of small live thumbnails above it, one per system with its name and status; clicking a thumbnail or pressing ← / → switches the big preview (remembered per round as `view`; thumbnails repaint when a version finishes or changes color) and are previewed at a real 1280px width scaled down to the card (re-fit with a ResizeObserver), and enlarge opens at 1280; phone rounds render at the card's width and enlarge at 390.
- Main-color switch under each finished card: the system's own color plus blue, green, teal, orange, pink and purple. A + swatch opens the browser's color picker for any color: colored systems recolor live while dragging and save on change; the system's exact primary becomes exactly the chosen color. For systems with a colored primary it recolors instantly in the browser (`src/features/arena/recolor.js` moves every color near the primary's hue to the chosen hue, keeping lightness and alpha; neutrals and other hues stay). Black-and-white systems (shadcn/ui) regenerate that one card from its current design with the color as a change request. The chosen color is stored with the design, used by copy, download, enlarge and as the base of the next change request, and the change request also asks every system to use it.
- Live previews use two stacked frames per card: each streamed update loads in the hidden frame and is swapped in when loaded, carrying over the scroll position, so a preview never flashes or jumps back to the top while it generates. The frames allow same-origin access (to read the scroll position) but never scripts.
- Compare once, then focus: the first round (and any round sent without a focus) compares the chosen systems. "Focus on this one" on a finished compared card shows a chip ("Focusing on the … version from round n; the others stop here"); sending makes that system the conversation's `focus`. Focused rounds generate only that system from its latest finished version (`focused: true`, one card, no pick button, no thumbnail row, the round's Web / Phone mode carried over); the request sends the base design and the last four change requests, since the base already holds earlier changes, so there is no round limit. While focused, the chip reads "Focused on …: changes apply to this version only", the system and Web / Phone controls are hidden, and its × ends the focus so the next message compares again. Picking a card from an earlier comparison moves the focus there.
- Sidebar: "New design", the conversations of this tab (newest first, up to 8), and under the open conversation a link to each round. Below 1024 px the sidebar is a drawer opened from a bar with the conversation title.
- Empty state: centered greeting, the composer and four suggestion cards that fill the text field.
- Bilingual UI through the global language switch; designs are generated in the current language.

## Information structure

1. Sidebar (drawer below 1024 px): New design, Recent conversations with round links
2. Main column: greeting and suggestions when empty; otherwise the thread of turns (user message, reply with design cards)
3. Composer docked at the bottom of the thread (centered when empty) with the privacy note
4. Enlarged preview dialog

## Interaction rules

- Previews are interactive but isolated: card and enlarged frames use `sandbox="allow-scripts"` without `allow-same-origin` (opaque origin: no access to this page, cookies or storage) and get a preview guard injected into `<head>`: a CSP (`default-src 'none'`, inline scripts and styles, Google Fonts, images only from images.unsplash.com / data:, `connect-src 'none'`, `form-action 'none'`) and a small script that cancels link navigation (in-page `#` links just scroll), blocks form submits and posts the scroll position to the page so repaints restore it. External scripts, meta refresh and `<base>` are stripped by the server and the page. Thumbnails stay script-free (`allow-same-origin` only, links cancelled). Downloads and copies are the design without the guard.
- The model may load Google Fonts and real photos from the checked Unsplash list in `api/_lib/photos.js` (topic, URL and description per photo; free under the Unsplash License, hotlinked from images.unsplash.com). It must not invent other image URLs; icons, charts and illustrations are inline SVG or CSS. Add photos only after checking that the link loads and shows what the description says.
- The model adds one small inline script so the design behaves like a prototype: tabs, switches, menus, modals, accordions and carousels work, forms validate, and buttons without a real target (Download CV…) show a demo toast. No external scripts, network, dialogs or storage; buttons and links also get :hover, :active and :focus-visible styles.
- Preview frames repaint about every 0.7 s while text streams, and once when a card finishes.
- A trailer comment `<!--arena:done|length|…-->` tells the page whether a design finished or was cut off; the page removes it from the HTML.
- Conversations (messages, screenshots, designs, the pick) live in the tab's `sessionStorage` (`ondesign-arena-session`, `{ conversations, activeId }`; the older array-of-rounds format is read as one conversation). When storage is full, the oldest other conversations are dropped first, then stored screenshots. A reload marks interrupted cards as cut off or failed so they can be retried.
- Escape closes the system menu and the drawer.
- Without the server function or API key the cards explain that the arena is not switched on; when DeepSeek rejects the key (401/403) they say the key was rejected. Retry stays available, because the key can be added later.
- On phones the cards of a reply scroll sideways with snap points instead of stacking.
- Respect `prefers-reduced-motion`: scrolling to a new turn is instant.

## Server contract

- DeepSeek OpenAI-compatible chat completions at `${DEEPSEEK_BASE_URL || "https://api.deepseek.com"}/chat/completions`, model `DEEPSEEK_MODEL || "deepseek-flash"` (DeepSeek-V4.1-Flash), `thinking: { type: "disabled" }` so the HTML streams immediately, `stream: true`, `max_tokens: 16000` (the 8K default cut long designs off), `temperature: 0.7`.
- `DEEPSEEK_API_KEY` must be set in the deployment environment; it never appears in code, the repository or the browser.
- The request names one design system; the server adds that system's public-guideline summary (colors, type, shape, components) to the prompt.
- Optional `skills` (array of ids from `SKILLS` in `api/design-arena.js`): unknown ids are ignored, duplicates removed, at most 4 kept; each skill's expert rules are appended to the task after the design system, and never override its colors, type or components. With motion or micro-interactions on, the script limit rises from about 80 to about 140 lines.
- An optional `image` (a `data:image/png|jpeg|webp|gif;base64,…` URL, up to 3.5M characters) is sent to the model as an `image_url` content part; `deepseek-flash` reads images. Without a base design the screenshot is the reference for content and structure, redrawn in the system's style; with one it illustrates the latest change. `prompt` may be empty when an image is sent.
- Guards: POST only, request body up to 4.5 MB (Vercel's limit; the local server matches it), same origin, prompt and each feedback up to 1,500 characters, up to 8 feedback entries, picked design up to 60,000 characters, and a best-effort per-visitor limit of 30 requests per 10 minutes (per function instance — add a platform rate-limit rule for real protection).
- `maxDuration` is 300 s for long generations, which needs Vercel Fluid compute or a plan that allows it.

## Keep

- The chosen systems side by side and the pick-then-reply loop in a chat layout.
- Screenshot input.
- Sandboxed previews without scripts.
- Copy and download of the generated HTML.
- The privacy note in the composer.

## Remove / avoid

- Executing generated scripts or giving previews same-origin access.
- Putting the API key in the code, the repository or the browser.
- Storing visitors' prompts or designs on the server.
- Claiming the designs are official Google, Ant Group or shadcn work; they are generated in the style of the public guidelines.
- Recreating the Library, Vocabulary or Skills browsing inside this page.
- Copying another product's branding; the layout follows the familiar chat pattern but uses ONDesign's own mark, tokens and copy.

## Modification boundary

The arena generates and compares designs. Browsing real cases belongs to the Library, explaining UI terms to Vocabulary, and configuring a Design DNA to the Launcher. When the arena's data handling or model provider changes, update the privacy page and `docs/pages/privacy.md` in the same change.
