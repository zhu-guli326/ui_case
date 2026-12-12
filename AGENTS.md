# ONDesign Agent Development Rules

This file is the single source of truth for AI-assisted website development in this repository. Read it before changing the site.

## 0. Mandatory per-page requirement documents

Every public product page must have its own independent requirement document under `docs/pages/`. These documents define the page's product purpose and modification boundary; they are not optional process notes.

`docs/pages/manifest.json` is the single machine-readable route-to-document index. Do not maintain a second route-to-requirement mapping elsewhere.

Required behavior for every page change:

1. Read this `AGENTS.md` first.
2. Identify the requested public route.
3. Resolve that route through `docs/pages/manifest.json`.
4. Read the mapped page requirement document **before editing code**.
5. If the current conversation lacks context, treat the page document as the primary product context instead of inferring the page from a screenshot or a one-line request.
6. Compare the new request with the document's page goal, core user task, core functions, information structure, interaction rules, keep/remove rules and modification boundary.
7. If the request intentionally changes a durable page responsibility, interaction contract or product boundary, update the page document first (or in the same change before code edits are considered complete), then update the canonical implementation.
8. Do not combine multiple pages into one requirement document. Shared site-wide behavior belongs in this file or the global design-system documentation; page-specific product decisions belong only in that page's own document.
9. Do not silently expand a page into adjacent product responsibilities. If a requested feature belongs to another page according to the requirement documents, keep the current page focused unless the user explicitly changes that boundary.
10. For a purely cosmetic change that does not alter any durable product decision, read the page document but do not update it just to create documentation churn.

If a requested public route has no manifest entry or no mapped document, stop treating the page as implementation-ready: create the independent page requirement document and manifest entry before the page change is considered complete.

The document format and new-page protocol live in `docs/pages/README.md`. Durable page requirement documents are explicitly allowed by this repository even though temporary process documentation is otherwise discouraged.

## 1. Core rule: replace, do not accumulate

`main` contains only the current production version of ONDesign. Git history is the archive and rollback mechanism.

When the user asks to modify, redesign, replace, optimize, restructure, or update an existing page or feature, treat the request as a **replacement of the current implementation by default**, not as permission to keep another version beside it.

Required behavior:

- Identify the current canonical HTML/CSS/JS/data implementation first.
- Modify the canonical files in place whenever the responsibility is unchanged.
- If the new implementation supersedes old code, delete the old code in the same change.
- Delete obsolete selectors, functions, DOM blocks, data fields, modules, assets, imports and event handlers once the replacement is active.
- Delete files that become unused after the replacement.
- Remove old references from HTML, JS, CSS, manifests, tests/checks and generated inputs.
- If code moves into a better stable responsibility module, migrate it and delete the old location in the same change.
- Never keep the previous design as commented code, hidden DOM, `display:none`, disabled feature flags, fallback branches, compatibility bridges, backup constants or unused assets just in case.
- Do not create parallel files such as `*-v2`, `*-v3`, `*-new`, `*-old`, `*-backup`, `*-final`, `*-reference-layout`, `*-override`, `*-fix`, `*-hardening`, `*-legacy`, `*-compat` or `*-redesign`.
- A reference website or screenshot is guidance for replacing the current design, not a reason to preserve both designs in source.
- If the user explicitly asks for two persistent product variants, then two implementations may exist; otherwise assume there should be only one.

### Replacement completion checklist

Before considering a requested replacement complete:

1. Confirm the new implementation is wired to the public route.
2. Search for the superseded selector/function/file/import/asset names.
3. Remove dead code and dead files revealed by that search.
4. Remove temporary migration scripts or workflows used only to perform the change.
5. Run the relevant repository checks.
6. Confirm the working tree represents only the current product, while the previous version exists only in Git history.

## 2. Global framework / App Shell contract

The global framework is fixed across public pages. Page features own page content; they do not own site chrome.

### Shared shell owns

- ONDesign brand/logo.
- Primary navigation and all navigation item ordering/copy.
- One Knowledge Library navigation link to `library.html`, covering Cases, UI Vocabulary and Design Skills/Tools; no dropdown or separate global links for these destinations.
- GitHub / X / Xiaohongshu links and GitHub star display.
- Start Designing is unlisted at the user's request (2026-10-31). Keep Launcher source and its direct URL as a backup; do not restore public navigation, promotional links or sitemap inclusion without an explicit request. This retention is an explicit exception to the default archive/cleanup rules.
- Chinese / English language switch.
- Shared header geometry, spacing, responsive behavior, active state, hover state and sticky behavior.
- Shared footer styling and global design tokens.

Canonical shared files:

- `src/core/app-shell/site-shell.css` — the only public-page stylesheet entry for shared chrome.
- `src/core/app-shell/app-shell.js` — the only source of global navigation markup, navigation items, language behavior and shared shell runtime.
- `src/components/site-header/site-header.css` — header/navigation implementation used through `site-shell.css`.
- `src/components/site-header/site-footer.css` — footer implementation used through `site-shell.css`.

### Public-page rules

- Every full public page must load `src/core/app-shell/site-shell.css` exactly once and `src/core/app-shell/app-shell.js` exactly once.
- Every full public page must use `<image2-site-header data-site-header></image2-site-header>` for the global header. Do not hand-write a second page-specific navigation bar.
- Do not directly load `design-tokens.css`, `language-switch.css`, `site-header.css`, or `site-footer.css` from an individual public page; `site-shell.css` owns those imports.
- Feature CSS under `src/features/**` must not style `.site-header`, `.site-nav`, `.site-brand`, `.global-language-switch`, `.site-footer`, or `image2-site-header`.
- Feature JS must not render its own global navigation or mutate global navigation items.
- If navigation needs to change, change the shared shell once so the change applies to every page.
- When the user asks to redesign one page, do not change the shared header/navigation/footer unless they explicitly ask for a global framework change.
- Page-specific headers, toolbars, tabs and sidebars are allowed inside `<main>` when they are part of that page's content; they must not masquerade as or replace the global navigation.
- Every listed public page carries a canonical link plus Open Graph and Twitter tags whose title and description match its `<title>` and meta description, and shares `assets/home/ondesign-social-card.jpg` (1200×630, the cover headline with real Library screens). Retake that image when the home cover changes.
- `sitemap.xml` lists exactly the listed public pages with a `lastmod`; add a new page to it and drop retired ones. Launcher, Launcher Visual and `404.html` stay out.
- `404.html` is served by Vercel for any missing path; it sets `<base href="/">` and is `noindex`.

## 3. Single Source of Truth

- Content pages share one structure (see Page structure in `docs/DESIGN_SYSTEM.md`): `<main class="… page-frame">`, a `.page-head` header (kicker, one h1, lead) and the empty shared `<footer class="site-footer" data-site-footer></footer>`, which `app-shell.js` fills. Do not hand-write footer markup or add page-level width rules.
- Knowledge Library, Skills (SKILL / WEB) and Vocabulary mount `<image2-knowledge-nav>` (`src/components/knowledge-nav/knowledge-nav.js`) at the top of `<main>`. It renders the `.page-tabs` bar between the four destinations and the current page's `.page-head`; do not add another hero below it. Skills mode switching may prevent native navigation only after the page runtime handles the request; modified clicks keep native browser behavior.

- Each public page has one current production implementation on `main`.
- `docs/pages/manifest.json` is the only route-to-requirement mapping; `docs/pages/README.md` explains the contract but does not duplicate the route list.
- Split files only by stable responsibility such as data, filtering, rendering, preview, i18n, detail or reusable components — never by design iteration.
- Avoid inline page `<style>` patches for normal feature work. Put accepted styles into the canonical feature stylesheet.
- Do not introduce a compatibility layer merely to avoid updating callers. Update callers and remove the obsolete interface when the product no longer needs it.
- Do not keep duplicate data in an override file when the canonical source can be corrected instead.

## 4. Default development workflow

For every website change:

1. Read this file.
2. Resolve the requested route through `docs/pages/manifest.json` and read the mapped requirement document.
3. Identify the public route and canonical feature files from the map below.
4. Search the exact selector, function, id, slug or domain involved before reading large files.
5. Edit only the current implementation and genuinely shared dependencies.
6. Replace old implementation rather than layering on top of it.
7. Delete superseded code/files/assets immediately after the new implementation is connected.
8. Re-read the page requirement document against the final behavior. Update it only if a durable product decision changed.
9. Run targeted checks, including `npm run check`.
10. Re-scan for stale version files, old imports, dead references and temporary tooling.

## 5. Default scope

- Work only in the requested public page, its direct feature implementation, and shared dependencies that are genuinely required.
- Search exact selectors, functions, slugs, ids, or domains before opening large files.
- Do not recursively scan the repository for a local page change.
- Root HTML files are deployed URL entries, not implementation locations.
- Do not add root JS/CSS/MJS implementations.

## 6. Do not load by default

- `demo/**` unless the task names that demo or case.
- `scripts/**` and `.github/**` unless the task concerns build, deployment, repository structure or CI.
- generated reports, audit output, screenshots, caches or temporary migration files.
- binary media (`*.png`, `*.jpg`, `*.jpeg`, `*.webp`, `*.gif`, `*.mp4`) unless the visual asset itself is the task.
- generated `catalog/index.js` unless validating the catalog build.

## 7. Context efficiency

- Treat tracked text files over 30 KB as context hotspots: search first and read only the relevant range.
- Avoid reading an entire file over 50 KB unless the task requires the full file.
- For CSS, locate the relevant selector first.
- For JS, locate the relevant export, handler, data object or renderer first.
- For catalog changes, edit exact source JSON under `catalog/cases`, `catalog/styles`, `catalog/brands` or `catalog/components`; do not edit generated `catalog/index.js` directly.

## 8. Current canonical feature map

The route-to-requirement mapping is not repeated here; resolve it through `docs/pages/manifest.json`. This section only maps product routes to canonical implementation responsibilities.

### Home

- Public URL: `learn.html` (`index.html` only redirects to it).
- CSS: `src/features/home/home.css`.
- JS: `src/features/home/home.js`.
- Do not create alternate Home styles or runtimes.

### Design arena

- Public URL: `arena.html`.
- CSS: `src/features/arena/arena.css`; JS: `src/features/arena/arena.js`.
- Server: `api/design-arena.js` (Vercel function, DeepSeek; needs `DEEPSEEK_API_KEY`, never committed). `scripts/serve_site.mjs` runs `/api/*` locally.
- Design-system summaries for all 8 systems live in `DESIGN_SYSTEMS` in the server function; the page's `SYSTEMS` catalog must use the same ids.
- Chat-style layout (sidebar, thread, docked composer). Screenshots go to the model as image input; the page downscales them before sending.

### Taste coach

- Public URL: `taste.html`.
- CSS: `src/features/taste/taste.css`; JS: `src/features/taste/taste.js`.
- Server: `api/design-critique.js` (review JSON + follow-up answers, DeepSeek with image input). Issues may only link existing UI Dictionary term ids, which the function imports from `src/features/vocabulary/data/index.js`.

### Taste drills

- Public URL: `drills.html`.
- CSS: `src/features/drills/drills.css`; JS: `src/features/drills/drills.js`; drill content: `src/features/drills/drills-data.js` (one principle per drill, bilingual, `render(good, language)`).
- No server calls; progress stays in the browser.

### Shared AI helpers

- `api/_lib/deepseek.js` owns DeepSeek access for every `/api/*` function: guards, rate limit, image validation and streaming. Do not copy these into a function.
- `api/_lib/photos.js` owns the checked Unsplash photo list the arena model may use; only add photos whose link and subject were checked.
- `src/core/media/screenshot.js` owns screenshot downscaling and paste/drop helpers for the AI pages.

### Info pages

- `about.html`, `contact.html`, `privacy.html` share `src/features/info/info.css`.
- These pages use the same global App Shell as every other full page.

### Vocabulary

- Public URL: `vocabulary.html`.
- Runtime: `src/features/vocabulary/vocabulary.js`.
- Main CSS entry: `src/features/vocabulary/vocabulary.css` plus responsibility styles under `src/features/vocabulary/styles/`.
- Data is split under `src/features/vocabulary/data/`; edit the category-specific module, not the whole data set.
- `vocabulary-i18n.js` owns Vocabulary page translations.
- `vocabulary-navigation-data.js` owns navigation deep-dive data.
- `vocabulary-card-config.js` owns card variants and media configuration.
- `vocabulary-preview.js` owns preview orchestration; `vocabulary-preview-media.js` owns preview media configuration.
- `vocabulary-component-data.js` and `vocabulary-search.mjs` are responsibility modules, not alternate versions.

### Skills

- Public URLs: `skills.html`, `skill-detail.html`.
- `skills.css` — current Skills directory styling.
- `skills.js` — directory runtime state, URL sync, media helpers, clipboard, GitHub stats and event wiring.
- `skills-data.js` — Skill catalog, translations, category labels, visual copy and official URLs.
- `skills-web-data.js` — design-reference website groups and catalog.
- `skills-filter.js` — pure filtering, source-code filtering and sorting helpers.
- `skills-render.js` — DOM rendering for filters, Skill cards, Web cards and inspector.
- `skills-design-systems.js` — design-system-specific data/behavior only.
- `skill-detail.js` / `skill-detail.css` — Skill detail page only.
- Add/edit a Skill repository in `skills-data.js`; add/edit a website in `skills-web-data.js`; change filtering in `skills-filter.js`; change markup in `skills-render.js`; change visual styling in `skills.css`.
- Preserve `window.image2SkillsCatalog`, `SKILL` and `WEB` modes, source-code filtering and URL state unless the requested product change explicitly changes that contract.

### Library

- Public URL: `library.html`.
- Page runtime: `src/features/library/library.js`.
- Base styles: `src/features/library/library.css`.
- Card styles: `src/features/library/library-cards.css`.
- Detail styles: `src/features/library/library-detail.css`.
- Spotlight controller: `src/features/library/library-spotlight.js`.
- Use `library-data.js`, `library-filter.js`, `library-card.js`, `library-detail.js`, `library-search.mjs`, `library-preview-config.mjs`, and `library-runtime.js` by responsibility.
- Do not recreate historical fixes, overrides, redesigns or compatibility layers.

### Launcher

- Public URL: `launcher.html`.
- Canonical core: `src/features/launcher/launcher-dna.css` and `src/features/launcher/launcher-dna.js`.
- `launcher-design-systems.js` owns the design-system picker/runtime and uses `design-systems-catalog.js` as its canonical catalog source.
- `launcher-preview-i18n.js` owns Launcher preview localization.
- `DESIGN_SYSTEMS_NOTICE.md` is required attribution/license documentation for the design-system source and must be retained while that source is used.
- Other Launcher files are allowed only when they own a distinct stable responsibility, not another Launcher version.
- Do not recreate workspace/state/url/hardening/simplified compatibility architectures.

### Launcher Visual Lab

- Public URL: `launcher-visual.html`.
- Product role: an explicitly requested local-review visual-control prototype that may coexist with production Launcher.
- Canonical implementation: `src/features/launcher-visual/launcher-visual.css` and `src/features/launcher-visual/launcher-visual.js`.
- It reuses the production Launcher catalogs and must not change `launcher.html` until the user approves promotion.

### Catalog

- Source data: `catalog/cases/*.json`, `catalog/styles/*.json`, `catalog/brands/*.json`, `catalog/components/*.json`.
- `catalog/index.js` is generated output; do not hand-edit it.

## 9. Repository cleanliness

The repository should contain product source and durable development infrastructure, not development history.

- Git history is the only default archive for replaced source.
- Do not keep one-shot migration scripts, temporary workflows, screenshots, process notes, benchmark dumps or abandoned experiments after a migration is complete.
- Do not keep source files whose only purpose is to preserve how the site used to work.
- Do not keep unused visual assets after their last production reference has been removed.
- Do not embed image binaries as base64 in HTML, CSS or JS.
- Ship media at the size it is shown: images as WebP no wider than 2× their largest display width, with `width`/`height` attributes; card and cover videos as H.264 MP4 with no audio, at most 960px wide, CRF 28, `+faststart`. Grid cards autoplay a short clip (`*-card.mp4`, about 8s) when the full video is large; the detail page keeps the full one.
- Text colors must reach WCAG AA (4.5:1 for body and small text). Use `--ds-color-text-tertiary` (#707070) for muted gray text and `--ds-color-primary-active` for small green text on light backgrounds; `--ds-color-primary` is for fills and large text.
- Do not recreate deleted `docs/**`, `references/**`, `tests/**`, `lab/**`, `src/legacy/**`, or feature `legacy/**` process structures unless the user explicitly requests a new product feature that genuinely needs them. The durable page requirement documents under `docs/pages/**` are an explicit exception.
- Do not create extra agent documentation under feature folders. Update this root `AGENTS.md` instead.

### Cleanup safety / live-route preservation

- For cleanup-only work, preserve the current live behavior: do not change DOM structure, CSS values, routes, public data contracts, user-visible copy, or interaction behavior unless the task explicitly asks for that product change.
- Before deleting a runtime module, trace both direct references from public HTML and transitive imports starting from the canonical JS entrypoint. A file not imported directly by HTML may still be required at runtime.
- Before deleting an asset, search HTML, CSS `url(...)`, JS/data objects, catalog source, iframe/demo references, and generated inputs. If reachability cannot be disproved, keep the file.
- Do not treat a zero-result code search as sufficient proof for deletion when dynamic paths, generated data, or runtime lookup may be involved.
- For cleanup work, prefer no deletion over an uncertain deletion. Report high-risk candidates instead of removing them.
- A cleanup is complete only after the canonical public routes still point to the same production entrypoints and the repository checks pass.

## 10. Validation

For normal repository changes, use the current lightweight checks:

- `npm run build:catalog -- --check` when catalog/source data is affected.
- `npm run check` for public paths, shared shell contract, canonical feature naming **and the per-page requirement-document contract**.
- `npm run check` must fail when a full public page lacks a manifest mapping, its mapped requirement document is missing, two pages share one requirement document, a requirement document is orphaned, or required document sections are missing.
- Keep CI green before considering a structural refactor complete.

## 11. Final self-check for the Agent

Before reporting a website update as complete, answer these questions internally:

- Did I resolve the requested route through `docs/pages/manifest.json`?
- Did I read the mapped page requirement document before editing?
- Does the page document still describe the final product behavior accurately?
- If a durable page responsibility, interaction contract or boundary changed, did I update that page document too?
- Did I change the canonical implementation rather than create a second version?
- Is any part of the old implementation still present only because I was afraid to delete it?
- Are there stale imports, selectors, event handlers, data fields or media references left behind?
- Did I leave a temporary migration workflow/script or compatibility bridge?
- Did I accidentally modify the global App Shell for a page-only request?
- Does the public route load the new implementation and only the new implementation?
- Can every old production version now be recovered from Git history instead of the current source tree?

If any answer indicates leftover historical source or stale requirement context, fix it before finishing.

## Cache and inline-style hygiene

- Do not append hand-maintained local asset query versions such as `?v=20260830`, `?v=v2`, or descriptive migration tags. Normal static delivery relies on HTTP cache validators; if immutable hashed assets are introduced later, they must come from a real build step rather than manual HTML edits.
- Accepted page CSS must live in the canonical feature stylesheet. Do not leave normal production styling in inline `<style>` blocks as a patch layer.
- A refactor that reduces an AI context hotspot should split by stable responsibility and keep orchestration entry files below roughly 50 KB when practical.
