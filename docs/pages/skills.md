# Skills Page Requirements

Last updated: 2026-12-12

## Page identity

- Public route: `skills.html`
- Product role: design Skill + Web reference discovery directory
- Canonical implementation: `src/features/skills/skills.css` and responsibility modules listed in `AGENTS.md`
- Shared knowledge-directory geometry and floating search: `src/core/app-shell/directory-page.css`
- Shared knowledge-page cleanup: `src/core/app-shell/knowledge-directory-cleanup.css`
- Supported top-level modes: `SKILL` and `WEB`
- The `WEB` mode keeps its URL and runtime key. The shared knowledge navigation names it `设计工具 / Design Tools` and switches to it inside the current document, and the filter rail repeats that choice as a compact `浏览类型` / `Browse type` switch.

## Page goal

Help users discover reusable design Skills, websites, design systems, UI references and implementation resources that can support AI Coding and interface design.

## Core user task

A user should be able to quickly understand what a resource is, what kind of reference it provides, whether source code is available, and whether it is worth opening or reusing.

## Core functions

- Switch between Skill and Web resource modes.
- Filter / sort resources.
- Preserve URL state for shareable filtered views.
- Support source-code availability as a clear filter / attribute.
- Organize Web references with understandable, multi-select categories.
- Show useful visual previews / screenshots when available.
- Allow copyable prompt / usage guidance where appropriate.
- Support card interactions such as flipped states only when they reveal useful additional information.

## Skill classification rule

- Classify a Skill by its primary creative output or working capability, not simply because it is broadly related to design.
- Interface-focused resources use `界面设计 / Interface design`.
- Poster, editorial print, zine, risograph, monochrome print and related graphic-output resources use `海报设计 / Poster design` when poster/editorial composition is their primary capability.
- A resource-specific category should not rename unrelated Skills globally.
- Example: `yanliudesign/mono-color-skill` is a poster/editorial-print Skill. Its card and detail category should be `海报设计 / Poster design`, while its description should emphasize one-ink or controlled two-ink editorial visuals, halftone/image treatment, negative space and restrained typography rather than UI/interface design.

## Resource categories

The Web directory filters by what a visitor is trying to do, in words that do not assume design vocabulary:

- 设计灵感 / Design inspiration
- 工具和素材 / Tools & assets
- 真实产品界面 / Real product UI
- 现成组件 / Ready-made components
- 页面区块 / Page sections
- 创意网站 / Creative sites
- 动效与动画 / Motion
- 个人作品集 / Personal portfolios
- 设计系统 / Design systems
- 有源代码 / Source code

Category wording can be refined, but three rules hold: the structure stays intuitive and never forces one resource into one narrow bucket, a label states what the visitor will find rather than naming an internal taxonomy, and a category with no resources is removed instead of shown as an empty filter.

## Information structure

1. The shared knowledge tab bar (案例库 / 设计 Skills / 设计工具 / UI 词典, with 设计 Skills / 设计工具 current) and the page header (kicker, title, one-line intro), both rendered by `<image2-knowledge-nav>`, followed by filter controls
2. Lightweight sorting controls
3. Resource list / visual cards, revealed in progressive batches with an explicit load-more action in Skill mode
4. One Skill's detail on `skill-detail.html`; a Web card opens the site itself
5. Direct action: visit, copy prompt, inspect source availability, etc.
6. Persistent bottom-centered floating search for Skill / Web resource discovery

## Interaction rules

- Do not promote or link to the unlisted Launcher backup from the footer.

- Keep the same shared four-destination knowledge navigation visible when moving between Library, Skills (SKILL / WEB), and Vocabulary. Highlight the current destination, including changes made with the Skills mode controls. During cross-page navigation, keep the global header and knowledge navigation visually stationary; only the content below transitions. Shared implementation: src/components/knowledge-nav/knowledge-nav.js and knowledge-nav.css.
- Mode switching happens through the shared knowledge navigation or the rail switch, and both drive the same request: requesting Design Tools (WEB) or Design Skills (SKILL) switches the directory inside the current Skills document and updates the URL, active state, filters and results without a full-page transition. The runtime reads the mode from the URL as the single source of truth.

- The knowledge-page shell is intentionally flat: page-level hero, overview and filter containers must not use card-style borders, rounded white panels or shadows.
- The page no longer keeps an independent hero / overview section; the shared knowledge-directory navigation stays visible on this route above filters and results.
- Skill and Web resource cards remain cards because they represent real independent resources; flattening the page shell must not remove their preview, hover, flip or direct actions.
- Filters must remain understandable and compact.
- The desktop filter sidebar is a narrow rail that leaves more width for visual resource cards while keeping category labels and counts readable. It stays sticky next to the results and scrolls inside its own capped height, so every filter remains reachable instead of being cropped or scrolled out of the page.
- At 820px and narrower the category filters become one row of pill chips that swipes sideways (group headings hidden, counts kept, the selected chip filled black), so results start right below the filters instead of after a tall checkbox list.
- Avoid large unused gutters; the directory should use available desktop width effectively.
- Skill cards keep a readable minimum width. The flow drops a column before cards become too narrow, so a wider window never produces narrower cards.
- The Skill wall caps at three columns on desktop. Wider windows grow the cards instead of adding a fourth column, so one screen remains a three-column wall. It drops to two columns below 1180px and one below 720px.
- The Skill wall is a staggered three-column flow with free card sizes: cards keep their own media-driven height and move up independently, so the wall never reads as a set of identical boxes. Image covers keep their intrinsic ratio; a cover height cap only trims unusually tall artwork. Video covers carry the ratio recorded in the catalog data, so a card has its final height before the recording loads its metadata.
- Skill mode reveals the directory in batches, starting with 24 cards and offering an explicit load-more action with the remaining count. The revealed batch follows the query: a new search, filter or sort starts from the first batch again, while background data refreshes keep the batch the user already revealed.
- Web mode shows the full list without batching in an even three-column grid (two on tablets, one on phones); every card has the same 16:10 preview frame, and a generated title tile shows while a recording loads or if it fails.
- Website entries with a recording preview lead the Web wall, because a moving preview shows what a site actually does; the curated order still decides everything else, and the curated design-system group follows the website list.
- Skill card descriptions clamp to two lines; the remaining detail stays on the skill detail page rather than pushing the cover wall taller.
- Cards should prioritize the actual resource and its visual evidence over decorative chrome.
- Skill card anatomy: cover, then the category as quiet text, the name with the curated mark, a two-line description and the source domain on one line. No fake browser bar, order numbers or overlays on the cover. The title link is stretched over the whole card, which opens the Skill detail page.
- Web card anatomy: preview, then purpose (and a 有源代码 / Source code mark when applicable), name, domain, a description clamped to three lines and one "适合 / Best for" line. The title link is stretched over the whole card and opens the site in a new tab.
- Every Web preview sits on a generated title tile (site name and domain). It shows while a recording without a poster loads and replaces the preview if the media fails, so a card never shows an empty strip or placeholder copy.
- Video previews play muted and loop while visible, and pause outside the viewport. Respect reduced-motion preferences by keeping automatic playback off; pointer hover or keyboard focus can explicitly preview the video.
- A card may autoplay a short `*-card.mp4` clip instead of a large full video; the skill detail page still plays the full cover video.
- WEB video previews keep their source aspect ratio and use the available card width without a fixed preview height or crop. The preview area is produced by the preview itself, so an entry without an official screenshot gets a generated tile with its own ratio instead of an empty strip. The desktop WEB list gives previews two broad columns; narrow screens use one column.
- A flipped card state should reveal additional useful content rather than repeat the front.
- Resources that cannot meaningfully flip should not fake a flip interaction.
- Source-code availability should remain visible and filterable.
- The primary search field is detached from the content toolbar and remains centered at the bottom of the viewport.
- Keep sorting accessible as a lightweight utility control at the top right of the results area, above the first card row. It stays a page-owned control row so it never competes with the search-only shared toolbar, and it must not sit inside the narrow filter rail, where its labels are forced to wrap. Do not display GitHub sync status, result fractions or a reset button here.
- Sorting applies to the Skill list only; WEB mode hides the sort control instead of showing a control that has no effect.
- Result-count-only or empty toolbar chrome should not remain after search moves to the floating dock.
- On desktop pointer devices, the floating search stays icon-sized while idle and expands only on hover or keyboard/input focus; this compact resting state must not block page content.
- Touch layouts should remain directly usable without requiring hover.
- The floating search uses the same shared geometry as Library and Vocabulary, while keeping Skills-specific placeholder text and filtering behavior.
- Chinese and English modes should expose equivalent resources and functionality.
- The directory no longer uses a Skills-scoped black hero; shared Library navigation handles the knowledge-directory context, while Skills focuses on filters and resource results.
- The shared page header from `<image2-knowledge-nav>` introduces the page; no other masthead or hero is rendered on this route.

## Keep

- `SKILL` and `WEB` modes unless explicitly changed by product requirements.
- Source-code filtering.
- Sorting and background GitHub statistics refresh.
- URL state.
- Existing responsibility split between data, filtering and rendering.
- Direct links to the original resource.

## Remove / avoid

- Page-level card chrome around the hero, overview or filter sidebar.
- Independent Skills hero / overview section after switching from the shared knowledge-directory navigation.
- Duplicate filter systems.
- Task-search controls that do not improve resource discovery.
- Result-count-only or empty toolbar chrome after search moves to the floating dock.
- A sort control inside the filter rail or in a full-width toolbar band, or a sort control that stays visible while it cannot affect the list.
- Forcing an extra card column at the cost of readable card width or readable descriptions.
- A fourth Skill column on very wide screens; the desktop wall stays at three columns.
- Rendering the entire Skill cover wall at once when the curated list keeps growing.
- A mode switch that is not one row: its two options share a single row, each option keeps its label and count on that row, and the option widths stay equal, so a label that cannot fit on one line is the wrong copy rather than a reason to wrap or stack.
- Large empty margins that reduce browsing efficiency.
- Repeated buttons or repeated resource metadata.
- Recreating Library or Vocabulary inside this page.
- A second inline search field in the page toolbar while the shared floating search is active.

## Modification boundary

Skills changes should improve discovery, comparison or reuse of external/internal design resources and Skills.

Case-study browsing belongs primarily to Library. UI-term learning belongs to Vocabulary. Active Design DNA configuration belongs to Launcher.
