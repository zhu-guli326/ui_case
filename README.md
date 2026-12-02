# ONDesign

Public source for <https://www.ondesign.tech/>.

- Root `*.html` files are deployed page routes.
- `src/` contains page and shared UI implementation.
- `assets/` contains site media.
- `catalog/` contains structured site data; `catalog/index.js` is generated.
- `demo/` contains runnable cases used by the Library.

## AI tools

- **Design arena** (`arena.html`): describe a screen (text and/or a screenshot), compare it in up to 3 of 18 design systems (Material 3, iOS, Ant Design, TDesign, Arco, Semi, WeUI, Vant, HarmonyOS, Polaris, Primer, Atlassian, Bootstrap and more), as a website or a phone screen, then focus on one version and keep refining it in a chat. Previews are interactive in an isolated sandbox; main colors can be switched instantly.
- **Taste coach** (`taste.html`): upload a UI screenshot for a structured review (scores in six dimensions, the issues to fix first with links to the UI Dictionary, a practice exercise) and ask follow-up questions.
- Both call DeepSeek through Vercel functions in `api/` (shared helpers in `api/_lib/`). Set `DEEPSEEK_API_KEY` in the Vercel project (never in the repository); `npm run dev` runs the functions locally when the variable is set in your shell.

## Required design system

**Every new public page, component, feature surface, and future visual refactor must follow the ONDesign global design system.**

- Canonical tokens: `src/core/app-shell/design-tokens.css`
- Design rules and new-page checklist: `docs/DESIGN_SYSTEM.md`
- New code should consume the canonical `--ds-*` tokens directly.
- Do not introduce a second page-level palette, spacing scale, radius system, control-height system, shadow system, or typography scale.
- Chinese pages follow Ant Design hierarchy/density with ONDesign green as the primary brand color.
- English pages use the same component geometry and tokens; language-specific differences are limited primarily to typography/density.

Install dependencies: `npm ci`

Rebuild the HeroUI home island after editing `home-hero.jsx` or its Tailwind input: `npm run build:home`. The generated `assets/home/interactive.js` and `interactive.css` are committed for the static host.

Local preview: `npm run dev`

Validation: `npm run check` (and `npm run build:catalog -- --check` when catalog data changes).