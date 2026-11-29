# About Page Requirements

Last updated: 2026-11-29

## Page identity

- Public route: `about.html`
- Product role: explain ONDesign and its purpose
- Shared implementation family: `src/features/info/info.css`

## Page goal

Give visitors a concise understanding of what ONDesign is, why it exists and what kind of design workflow it supports.

## Core user task

A visitor should be able to understand what ONDesign does, why Design DNA matters, and where to go next without reading internal project history or product documentation.

## Core functions

- Explain the project purpose.
- Clarify the relationship between AI Coding, UI references and Design DNA.
- Provide relevant navigation to core product areas.
- Support Chinese and English versions.

## Information structure

1. What ONDesign is (hero lead + what we do)
2. Where to start: four cards for Design Tools, Design Skills, UI Dictionary and Case Library, using the same wording as the knowledge directory
3. Why it exists
4. Content principles
5. Open source link (GitHub)

## Shared layout (About / Contact / Privacy)

- One shared implementation: `src/features/info/info.css` (layout and visuals, global `--ds-*` tokens only, no page-local `:root`) and `src/features/info/info.js` (language swap and copy buttons).
- Hero (kicker, title, one-sentence lead), then a sticky side rail beside a single readable text column. The rail switches between About / Contact / Privacy (current page marked) and lists this page's sections as anchors. Below 900px the rail becomes one row of the three page links and the section list is hidden.
- Chinese and English share one DOM: every translatable element carries `data-zh` / `data-en` (title and meta description included) and `info.js` swaps them through `image2I18n.registerPage`.
- The pages must not scroll horizontally at any width; wide tables scroll inside their own container.

## Interaction rules

- Keep the page primarily informational and easy to scan.
- Use links and CTAs only when they help users continue into a core ONDesign flow.
- Do not introduce editor-like controls or browsing systems that belong to product pages.
- Keep Chinese and English content structurally equivalent.

## Keep

- Concise product explanation.
- Shared global App Shell.
- Clear links to core product flows.

## Remove / avoid

- Product configuration controls.
- Full case or resource directories.
- Long internal development history.

## Modification boundary

This page explains the product; it does not perform the main product workflows. Functional design tools belong on their dedicated pages.
