# Contact Page Requirements

Last updated: 2026-11-29

## Page identity

- Public route: `contact.html`
- Product role: provide a clear way to contact / reach ONDesign
- Shared implementation family: `src/features/info/info.css`

## Page goal

Help visitors find the correct contact or project communication channels with minimal friction.

## Core user task

A visitor should be able to identify the right way to reach ONDesign, understand what each channel is for, and continue without navigating through unrelated product content.

## Core functions

- Present the supported contact methods.
- Keep external links accurate and understandable.
- Support Chinese and English versions.

## Information structure

1. Short contact context (hero lead)
2. Channels: email first (address shown as text, a mailto action and a copy-address button, plus the response expectation), then GitHub, X and RED as external links
3. What to include when writing (page problems, content suggestions, collaboration or advertising)

## Shared layout (About / Contact / Privacy)

- One shared implementation: `src/features/info/info.css` (layout and visuals, global `--ds-*` tokens only, no page-local `:root`) and `src/features/info/info.js` (language swap and copy buttons).
- Hero (kicker, title, one-sentence lead), then a sticky side rail beside a single readable text column. The rail switches between About / Contact / Privacy (current page marked) and lists this page's sections as anchors. Below 900px the rail becomes one row of the three page links and the section list is hidden.
- Chinese and English share one DOM: every translatable element carries `data-zh` / `data-en` (title and meta description included) and `info.js` swaps them through `image2I18n.registerPage`.
- The pages must not scroll horizontally at any width; wide tables scroll inside their own container.

## Interaction rules

- Keep contact actions direct and obvious.
- External destinations should be clearly distinguishable and use the correct destination.
- Avoid long forms or multi-step contact flows unless explicitly required by a future product decision.
- Keep Chinese and English content structurally equivalent.

## Keep

- Simple, direct contact information.
- Shared global App Shell.

## Remove / avoid

- Unrelated product marketing sections.
- Launcher or Library functionality.
- Long forms unless explicitly required by a future product decision.

## Modification boundary

This page only handles contact and communication entry points. Broader product explanation belongs on About; product workflows stay on their dedicated pages.
