# ONDesign Global Design System

> **Required rule:** every new public page, component, feature surface, and future visual refactor MUST follow this design system first. Do not introduce a second palette, spacing scale, radius system, control-height system, shadow system, or page-local typography scale unless there is a documented exception.

## Source of truth

The canonical implementation lives in:

`src/core/app-shell/design-tokens.css`

New code should consume the `--ds-*` tokens directly.

Existing aliases such as `--page`, `--surface`, `--accent`, and `--ant-*` remain only for backward compatibility with older pages. Do not use those aliases as the starting point for new implementations.

## Language policy

ONDesign uses one shared component system across Chinese and English.

- **Chinese (`zh-CN`)**: follows Ant Design hierarchy, density, typography rhythm, control sizing, neutral surfaces, border treatment, and interaction states. Interactive chrome is ink-first (black/white, `--ds-color-text`); ONDesign green is reserved for semantic success states and content artwork.
- **English (`en`)**: uses the same colors, component geometry, spacing, radius, controls, elevation, and states. Only typography can be slightly more editorial: larger body copy, tighter heading line-height, and modest negative heading tracking.

Language switching must not change component geometry or create a different visual system.

## Canonical token groups

### Color

Use semantic tokens instead of hard-coded values:

- `--ds-color-primary`
- `--ds-color-primary-hover`
- `--ds-color-primary-active`
- `--ds-color-primary-soft`
- `--ds-color-text`
- `--ds-color-text-secondary`
- `--ds-color-text-tertiary`
- `--ds-color-bg-page`
- `--ds-color-bg-container`
- `--ds-color-bg-subtle`
- `--ds-color-border`
- `--ds-color-border-subtle`

### Spacing

4px base rhythm only:

`--ds-space-1` through `--ds-space-24`

Prefer 8 / 12 / 16 / 24 / 32 / 40 / 48px for common UI composition.

### Radius

Use only:

- `--ds-radius-sm` = 4px
- `--ds-radius-md` = 6px
- `--ds-radius-lg` = 8px
- `--ds-radius-xl` = 12px
- `--ds-radius-2xl` = 16px
- `--ds-radius-pill` for pills only

### Controls

- Small: `--ds-control-height-sm` = 24px
- Default: `--ds-control-height-md` = 32px
- Large: `--ds-control-height-lg` = 40px
- Hero / primary large CTA: `--ds-control-height-xl` = 48px

### Elevation

Use `--ds-shadow-sm`, `--ds-shadow-md`, and `--ds-shadow-lg` only. Avoid custom large decorative shadows for ordinary UI cards.

### Typography

Use the shared semantic scale:

- `--ds-font-size-xs`
- `--ds-font-size-sm`
- `--ds-font-size-body`
- `--ds-font-size-body-lg`
- `--ds-font-size-title-sm`
- `--ds-font-size-title`
- `--ds-font-size-heading-sm`
- `--ds-font-size-heading`
- `--ds-font-size-display-sm`
- `--ds-font-size-display`

Chinese headings should use strong, clear hierarchy and no artificial letter spacing. English headings may use modest negative tracking through the language tokens.

#### Global App Shell typography boundary

The Site Header, Footer, language switch and other shared App Shell chrome are global components. Their typography must never inherit a page-level Design System, runtime preview font or page-specific `--dna-*` variables.

- Shared chrome resolves directly from the global `zh / en` font stacks.
- Page feature CSS must scope alternate typography to the page content container, never to `body`, `html`, or an ancestor of shared App Shell components.
- Runtime design-system variables may style a workspace or preview, but must not leak into Header / Footer.
- The Header includes an explicit typography guard so page-level fonts cannot override it accidentally.

#### Global header typography

The shared site header must use the same typography contract on every public page. Header geometry, pill shape, icon sizing and control treatment are separate concerns and must not be changed as part of typography-only cleanup.

The font system is global; interaction states are not visually identical. Font family, size, tracking and line-height stay fixed across states, while weight and color communicate hierarchy.

- Default primary navigation: `14px`, medium (`500`) weight, body font family, normal letter spacing, Ant Design-like body line-height.
- Hover / focus: keep the same `500` weight and all typography metrics; use the global interaction color/state only.
- Current page: same family / size / tracking / line-height, semibold (`600`) and ink (`--ds-color-text`).
- Start Designing is withdrawn from public navigation; its page and source remain an unlisted backup.
- Chinese navigation: always `0` letter spacing; never use monospace or Latin negative tracking.
- English navigation: use the same body-family navigation treatment for consistency; no decorative tracking in application chrome.
- Language switch labels: same body font; selected state may use a stronger weight.
- GitHub star count: use the global number font with tabular numerals and semibold weight.
- Dropdown item typography follows the same body scale; descriptions use the global caption scale.
- Responsive font-size reductions are allowed, but each breakpoint must remain global and identical across pages.

The canonical header typography implementation lives in `src/components/site-header/site-header-typography.css` and is imported by `site-shell.css` after the base header styles.

### Layout

- Page gutter: `--ds-page-gutter`
- Content max width: `--ds-content-max`
- Readable copy width: `--ds-content-readable`
- Directory/sidebar width: `--ds-sidebar-width`

- Shared page width: `--ds-page-width` (`min(--ds-page-max, 100% - 2 × gutter)`, max 1280px)

Do not create page-specific horizontal gutter systems unless the page is a deliberate immersive/edge-to-edge experience.

## Page structure

Every content page (Library, Skills, UI dictionary, Taste drills, About, Contact, Privacy, Skill detail) opens and closes the same way, so moving between pages feels like one site:

1. The global header (`<image2-site-header>`).
2. `<main class="… page-frame">`: the shared page width, aligned with the header and footer. Page-specific width rules are not allowed on top of it.
3. Optional `.page-tabs`: a compact pill tab bar between sibling pages (the knowledge pages use it for 案例库 / 设计 Skills / 设计工具 / UI 词典). It scrolls sideways on phones.
4. `.page-head`: a small green mono kicker (`.page-head-kicker`), one `h1` (30–42px, weight 600, start-aligned) and one lead line (`.page-head-lead`). A page may put extra content beside it (for example drill stats), but not a second hero.
5. The page's own content on `--ds-color-bg-page`.
6. The shared footer: `<footer class="site-footer" data-site-footer></footer>`, left empty. `app-shell.js` fills it with the brand, a three-group site map and the legal / social row.

Styles live in `src/components/page-head/page-head.css` (imported by `site-shell.css`) and `src/components/site-header/site-footer.css`. Tool pages (Design arena, Taste coach) keep their full-screen app layout, and the home page keeps its marketing layout and own footer.

## New page checklist

Before merging a new page, verify:

1. `site-shell.css` is loaded, so global tokens and shared navigation are inherited.
2. All primary colors come from `--ds-color-*`.
3. All spacing comes from `--ds-space-*`.
4. Radius, controls, shadows and focus states use the canonical tokens.
5. Chinese and English share the same DOM/component geometry.
6. Chinese follows Ant Design density and typography rhythm.
7. English differences are limited to language-specific typography/density tokens.
8. No page-local `:root` block creates another design system.
9. No new feature stylesheet redefines `--accent`, `--page`, or `--surface` as a separate brand system.
10. Focus, hover, active, disabled and selected states are visible and consistent.
11. Shared header typography is inherited from `site-header-typography.css`; pages must not override navigation font family, size, weight, line-height, or tracking.
12. Alternate page/design-system fonts are scoped below the App Shell and cannot leak into Header / Footer.
13. Content pages follow **Page structure**: `page-frame` main, `.page-head` header and the empty shared footer.

## Allowed exceptions

Immersive editorial sections, full-screen art direction, demos, and reference reproductions may intentionally depart from ordinary card/component geometry. Even then, navigation, controls, forms, focus states, and surrounding application chrome should still use global tokens.

If an exception is necessary, document it in the feature stylesheet with a short comment explaining why it cannot use the global token value.
