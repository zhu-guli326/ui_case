# Privacy Page Requirements

Last updated: 2026-12-11

## Page identity

- Public route: `privacy.html`
- Product role: communicate ONDesign privacy information
- Shared implementation family: `src/features/info/info.css`

## Page goal

Present privacy-related information clearly, accurately and separately from product marketing or feature workflows.

## Core user task

A visitor should be able to understand what privacy-relevant services or data practices apply to the site, what external services are involved when relevant, and where to find policy contact or update information.

## Core functions

- Explain relevant privacy practices in readable language.
- Keep the content consistent with the site's actual behavior and integrations.
- Support Chinese and English versions when translations are maintained.

## Information structure

1. Scope / introduction with the last-updated date
2. At a glance: no account, settings stay in the browser, analytics, advertising, design arena
3. Browser storage table listing every localStorage / sessionStorage key the site writes and why
4. Analytics: Google Analytics (page views plus a few product events such as opening a case, generating a design or answering a drill, sent with `gtag`; never prompt text or screenshots) and Microsoft Clarity (heatmaps and session replays). The site has no event endpoint of its own and no analytics session ID.
5. Design arena: the request, change requests, uploaded screenshots (downscaled in the browser) and the picked design's code go through the site's server to DeepSeek's model; the server does not store them; conversations and the system choice stay in the tab's sessionStorage (`ondesign-arena-session`, `ondesign-arena-systems`, `ondesign-arena-skills`); DeepSeek's own policy governs its handling; designs are not official work by Google, Ant Group, shadcn, Apple, Microsoft, IBM or the other systems' authors
   Taste coach (`#taste`): uploaded screenshots (downscaled in the browser), notes, follow-up questions and the earlier review go through the site's server to DeepSeek's model; the server does not store them; the thread stays in the tab's sessionStorage (`ondesign-taste-session`).
   Taste drills keep results only in the browser: `ondesign-drills-progress` (localStorage, right / total per drill and best streak) and `ondesign-drills-round` (sessionStorage, the round in progress).
6. Google AdSense and cookies
7. Third-party resources the browser loads (GitHub API, shields.io, jsDelivr, Unsplash) and outbound links
8. Contact

## Shared layout (About / Contact / Privacy)

- One shared implementation: `src/features/info/info.css` (layout and visuals, global `--ds-*` tokens only, no page-local `:root`) and `src/features/info/info.js` (language swap and copy buttons).
- Hero (kicker, title, one-sentence lead), then a sticky side rail beside a single readable text column. The rail switches between About / Contact / Privacy (current page marked) and lists this page's sections as anchors. Below 900px the rail becomes one row of the three page links and the section list is hidden.
- Chinese and English share one DOM: every translatable element carries `data-zh` / `data-en` (title and meta description included) and `info.js` swaps them through `image2I18n.registerPage`.
- The pages must not scroll horizontally at any width. At 640px and narrower the storage table turns each row into a small stacked card (what, why, where) instead of a sideways-scrolling table.

## Interaction rules

- Keep the page policy-focused and easy to scan.
- Links to external policies or services should be clearly labeled and accurate.
- Do not hide material privacy information behind unrelated product interactions.
- When site integrations change privacy-relevant behavior, review this document and the visible policy content together.

## Keep

- Clear policy-oriented structure.
- Shared global App Shell.
- Content aligned with actual site behavior.

## Remove / avoid

- Product configuration features.
- Case / resource browsing.
- Promotional claims that distract from privacy information.

## Modification boundary

This page is policy content only. Any feature implementation that changes the site's real data behavior must be reflected here when relevant, but the implementation itself belongs in the appropriate feature or core module.
