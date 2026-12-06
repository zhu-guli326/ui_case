// ONDesign design arena (Vercel serverless function, POST /api/design-arena).
//
// One request generates ONE design in ONE design system; the arena page sends
// one request per design system the visitor chose (up to three, in parallel)
// so each card streams in on its own. The visitor may attach a screenshot,
// which goes to the model as an image input. The model is DeepSeek's
// OpenAI-compatible chat API (deepseek-flash reads images); the reply is a
// single self-contained HTML document, streamed to the browser as plain text
// while it is generated.
//
// DeepSeek access, guards and streaming live in api/_lib/deepseek.js.
import { createRateLimiter, guard, readImage, streamCompletion } from "./_lib/deepseek.js";
import { PHOTO_PROMPT } from "./_lib/photos.js";

export { setFetchForTesting } from "./_lib/deepseek.js";

export const config = { maxDuration: 300 };

const MAX_PROMPT_CHARS = 1500;
const MAX_FEEDBACK = 8;
const MAX_BASE_CHARS = 60000;
const rateLimited = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });

// Compact, public-guideline summaries. They describe the visual language the
// model must follow; they are not the systems' own code or assets.
export const DESIGN_SYSTEMS = {
  material3: {
    name: "Google Material Design 3",
    spec: `Material Design 3 with Google's own product palette (as in Gmail, Drive and Calendar), not the purple baseline demo theme.
Color roles: primary #0B57D0, on-primary #FFFFFF, primary-container #D3E3FD, on-primary-container #041E49, secondary #00639B, secondary-container #C2E7FF, tertiary #146C2E, tertiary-container #C4EED0, surface #FFFFFF, surface-container-lowest #FFFFFF, surface-container-low #F8FAFD, surface-container #F0F4F9, surface-container-high #E9EEF6, surface-container-highest #DDE3EA, on-surface #1F1F1F, on-surface-variant #444746, outline #747775, outline-variant #C4C7C5, error #B3261E.
Use primary and primary-container for emphasis; keep large surfaces white or the light surface containers. Use secondary and tertiary only for small accents (chips, badges, icons), never as large color blocks or card backgrounds.
Type: Roboto (load from Google Fonts). Display small 36/44, headline medium 28/36, headline small 24/32, title large 22/28, title medium 16/24 weight 500, body large 16/24, body medium 14/20, label large 14/20 weight 500.
Shape: extra-small 4px, small 8px, medium 12px (cards), large 16px (FAB, sheets), extra-large 28px (dialogs), full (buttons, chips are 8px).
Elevation is shown mainly with tonal surface containers, with soft shadows only on raised elements.
Components: filled / tonal / outlined / text buttons 40px tall with full-pill radius and 24px side padding; FAB 56px with 16px radius; top app bar; navigation bar 80px tall with pill-shaped active indicator, or navigation rail on wide screens; cards (elevated, filled, outlined) with 12px radius; filled or outlined text fields 56px tall; assist / filter chips 32px tall with 8px radius; lists with 56–72px rows; Material Symbols-like icons drawn with simple inline SVG.`,
  },
  antd: {
    name: "Ant Design 5",
    spec: `Ant Design 5 (default theme).
Color: primary #1677FF (hover #4096FF, active #0958D9), success #52C41A, warning #FAAD14, error #FF4D4F, text rgba(0,0,0,0.88), secondary text rgba(0,0,0,0.65), tertiary text rgba(0,0,0,0.45), border #D9D9D9, split line #F0F0F0, layout background #F5F5F5, container #FFFFFF, fill #F5F5F5.
Type: system font stack -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif. Base 14px with line height 1.5715; headings 38 / 30 / 24 / 20 / 16px, weight 600.
Size and shape: control heights 32px (small 24px, large 40px); border radius 6px (small 4px, large 8px); 8px spacing grid; subtle shadows (0 1px 2px rgba(0,0,0,0.03), 0 1px 6px -1px rgba(0,0,0,0.02)).
Layout and components: enterprise layout with a dark or light Sider menu and a Header, breadcrumb, page header with title and actions; Card with a title bar and 8px radius; primary / default / dashed / text / link buttons; Table with a light header row (#FAFAFA) and row hover; Form with labels above or to the left; Input, Select, DatePicker look; Tag, Badge, Statistic, Steps, Tabs with an underline ink bar, Pagination; outline icons drawn with simple inline SVG.`,
  },
  shadcn: {
    name: "shadcn/ui",
    spec: `shadcn/ui (default neutral / zinc theme).
Color: background #FFFFFF, foreground #09090B, card #FFFFFF, muted #F4F4F5, muted-foreground #71717A, accent #F4F4F5, border and input #E4E4E7, primary #18181B, primary-foreground #FAFAFA, secondary #F4F4F5, secondary-foreground #18181B, destructive #EF4444, ring #A1A1AA. Mostly monochrome; color comes from content (charts, avatars, status dots).
Type: Inter or Geist (load Inter from Google Fonts). text-sm 14px for most UI, text-xs 12px for meta, headings with tight tracking (-0.02em): 30px / 24px / 20px, weight 600.
Size and shape: radius 0.5rem (8px) for controls, 0.75rem (12px) for cards; buttons 36px tall (h-9) with 16px padding; inputs 36px tall with a 1px border; shadow-sm on cards; generous whitespace with 16px / 24px padding.
Components: Card (header with title and muted description, content, footer); Button variants default (black), secondary (zinc), outline, ghost, link; Input, Label, Select, Switch, Checkbox; Tabs as a muted pill track with a white active tab; Badge; Table with muted header text and hairline rows; Avatar; Separator; dropdown and command-palette look; lucide-style outline icons drawn with simple inline SVG.`,
  },
  apple: {
    name: "Apple Human Interface Guidelines (iOS)",
    spec: `Apple Human Interface Guidelines, iOS light appearance.
Color: system blue #007AFF as the tint, system green #34C759, system red #FF3B30, system orange #FF9500; label #000000, secondary label rgba(60,60,67,0.6), tertiary label rgba(60,60,67,0.3); grouped background #F2F2F7 with white #FFFFFF grouped cells; separator rgba(60,60,67,0.29); system gray 6 #F2F2F7 fills.
Type: the system font (-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", sans-serif). Large title 34/41 bold, title 1 28/34, title 2 22/28, title 3 20/25, headline 17/22 semibold, body 17/22, callout 16/21, subheadline 15/20, footnote 13/18, caption 12/16.
Shape and size: inset grouped lists with 10–12px corner radius and 44px minimum rows, hairline separators inset from the leading edge; cards 12–16px radius; buttons as filled or tinted capsules or rounded rectangles 44–50px tall; 16px side margins.
Components: navigation bar with a large title that sits on the background; inset grouped table views with chevrons and secondary values on the right; segmented control (gray track, white raised selected segment); switches (green when on); tab bar 49px tall with icon over label, tinted when selected; translucent materials suggested with a light blur-like white; SF Symbols-like icons drawn with simple inline SVG.`,
  },
  fluent: {
    name: "Microsoft Fluent 2",
    spec: `Microsoft Fluent 2 (web, light theme).
Color: brand #0F6CBD (hover #115EA3, pressed #0F548C), brand background tint #EBF3FC; neutral foreground #242424, secondary #424242, tertiary #616161; neutral background #FFFFFF with canvas #FAFAFA and subtle #F5F5F5; stroke #D1D1D1 (accessible stroke #616161); success #107C10, warning #F7630C, danger #C50F1F.
Type: "Segoe UI", "Segoe UI Web", -apple-system, "PingFang SC", sans-serif. Caption 12/16, body 14/20, body strong 14/20 semibold, subtitle 20/28 semibold, title 3 24/32 semibold, title 2 28/36, large title 40/52.
Shape and size: corner radius 4px for controls (2px small, 8px for cards and dialogs, 12px for large surfaces); control height 32px (24px small, 40px large); 4px spacing ramp (4, 8, 12, 16, 20, 24); layered depth with soft shadows (shadow 4: 0 2px 4px rgba(0,0,0,0.14), 0 0 2px rgba(0,0,0,0.12)).
Components: primary (brand filled), default (white with stroke), subtle and transparent buttons; command bar; nav drawer with a brand-colored selection indicator; cards; data grid with light row hover; input with a bottom accent stroke that turns brand on focus; tabs with a brand underline; persona avatars; badges; Fluent-style outline icons drawn with simple inline SVG.`,
  },
  carbon: {
    name: "IBM Carbon",
    spec: `IBM Carbon Design System (White theme).
Color: interactive / primary button #0F62FE (hover #0050E6), text primary #161616, text secondary #525252, helper #6F6F6F; background #FFFFFF, layer-01 #F4F4F4, layer-02 #FFFFFF; border-subtle #E0E0E0, border-strong #8D8D8D; support error #DA1E28, success #24A148, warning #F1C21B, info #0043CE; focus outline 2px #0F62FE.
Type: IBM Plex Sans (load from Google Fonts), IBM Plex Mono for code. Productive type set: body-01 14/20, body-02 16/24, heading-01 14/18 semibold, heading-03 20/28, heading-05 32/40 regular, display headings light weight 42–60px; letter spacing 0.16px on small text.
Shape and size: square corners (radius 0) on buttons, inputs, tiles and modals; 2x grid with 8px base (spacing 8, 16, 24, 32, 48); buttons 48px tall with the label left-aligned and an icon on the right, full-bleed in forms; inputs 40px tall on a #F4F4F4 field with a bottom border.
Components: UI shell header (black #161616 bar with white text), side nav, tiles (flat #F4F4F4 or white on gray), data table with a #E0E0E0 header and zebra or hairline rows, tags as small pills, notifications with a colored left border, tabs with a bottom line; Carbon-style outline icons drawn with simple inline SVG.`,
  },
  chakra: {
    name: "Chakra UI",
    spec: `Chakra UI (default theme, light mode).
Color: blue.500 #3182CE as the main color scheme (blue.600 #2B6CB0 hover), teal.500 #319795 and purple.500 #805AD5 as accents; gray.800 #1A202C text, gray.600 #4A5568 secondary, gray.500 #718096 muted, gray.200 #E2E8F0 borders, gray.50 #F7FAFC page background; green.500 #38A169, red.500 #E53E3E, orange.400 #F6AD55.
Type: Inter or the system font stack; headings bold with sizes 4xl 36px, 2xl 24px, xl 20px, lg 18px; body md 16px, sm 14px, xs 12px; line height 1.5.
Shape and size: radius md 6px (sm 2px, lg 8px, xl 12px, full for pills and avatars); buttons 40px tall (32px sm, 48px lg) with semibold labels; spacing scale of 4px (2 = 8px, 4 = 16px, 6 = 24px); shadows sm / md / lg (md: 0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -1px rgba(0,0,0,0.06)).
Components: solid, outline, ghost and link buttons in the color scheme; Card / Box surfaces with md shadow and lg radius; Stat with label, number and help text with arrow; Badge (subtle tinted); Tabs (line or soft-rounded); Avatar; Progress bars; Input with gray.200 border and blue focus ring; simple outline icons drawn with inline SVG.`,
  },
  elementplus: {
    name: "Element Plus",
    spec: `Element Plus (default theme).
Color: primary #409EFF (light-3 #79BBFF, dark-2 #337ECC), success #67C23A, warning #E6A23C, danger #F56C6C, info #909399; text primary #303133, regular #606266, secondary #909399, placeholder #A8ABB2; border #DCDFE6, border lighter #EBEEF5; fill #F5F7FA; page background #F2F3F5; white surfaces.
Type: "Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", Arial, sans-serif. Base 14px; titles 20px / 18px / 16px; small 13px and 12px.
Shape and size: radius 4px (small 2px, round 20px for round buttons, circle for icon buttons); component height 32px (large 40px, small 24px); light shadow 0 0 12px rgba(0,0,0,0.12) on popovers and cards that are set to always show shadow.
Components: admin layout with an el-menu side bar (often dark #304156 or white) and a header with breadcrumb; el-card with a header divided by a border; buttons primary / success / plain / text / link; el-table with #F5F7FA header row and stripe option; el-form with right-aligned labels; el-tag (light tinted); el-pagination; el-steps; el-tabs (card or border-card); simple outline icons drawn with inline SVG.`,
  },
  arco: {
    name: "Arco Design (ByteDance)",
    spec: `Arco Design (default light theme).
Color: primary arcoblue-6 #165DFF (hover #4080FF, active #0E42D2, light #E8F3FF), success #00B42A, warning #FF7D00, danger #F53F3F, link #165DFF; text #1D2129 (title), #4E5969 (body), #86909C (secondary), #C9CDD4 (disabled); border #E5E6EB; fill #F2F3F5 / #F7F8FA; white containers.
Type: Inter, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif. Base 14px / 22px; titles 20px / 16px weight 500; small 12px.
Shape and size: radius 2px small, 4px default (buttons, inputs), 8px cards and modals; control heights 32px (24 mini, 28 small, 36 large); 4px spacing grid; light shadow 0 4px 10px rgba(0,0,0,0.1) on popups.
Components: layout with a white side menu and a header; cards with a bordered title row; primary / secondary (light grey fill) / outline / text buttons; tables with #F2F3F5 header; tags with light fills; statistics; steps; tabs with a blue line; form items with labels on the left; Arco-style line icons drawn with inline SVG.`,
  },
  tdesign: {
    name: "TDesign (Tencent)",
    spec: `TDesign (Tencent, default light theme).
Color: brand #0052D9 (hover #366EF4, active #003CAB, light #F2F3FF), success #2BA471, warning #E37318, error #D54941; text rgba(0,0,0,0.9) primary, rgba(0,0,0,0.6) secondary, rgba(0,0,0,0.4) placeholder; border #DCDCDC, component stroke #E7E7E7; page background #F3F3F3; containers #FFFFFF; gray fills #F3F3F3 / #EEEEEE.
Type: "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif. Body 14px / 22px; titles 20px / 28px and 16px / 24px weight 600; small 12px / 20px.
Shape and size: radius 3px small, 6px default (buttons, inputs, cards), 9px large, 12px extra large; control heights 32px (24 small, 40 large); 4px base spacing (8, 12, 16, 24); shadows 0 3px 14px 2px rgba(0,0,0,0.05) on floating layers.
Components: enterprise layout with a dark or white side navigation and a top header; cards; primary / outline / dashed / text / variant base buttons; tables with zebra or bordered rows; tags (light, outline); steps; tabs with a sliding brand bar; dialogs; TDesign-style line icons drawn with inline SVG.`,
  },
  semi: {
    name: "Semi Design (Douyin)",
    spec: `Semi Design (Douyin / ByteDance, default light theme).
Color: primary #0064FA (hover #0062D6, light rgba(0,100,250,0.1)), secondary #0095EE, tertiary #6B7075, success #3BB346, warning #FC8800, danger #F93920; text #1C1F23 (0), rgba(28,31,35,0.8) (1), rgba(28,31,35,0.62) (2), rgba(28,31,35,0.35) (3); border rgba(28,31,35,0.08); fill rgba(46,50,56,0.05) / 0.09 / 0.13; background #FFFFFF, page #F7F8FA.
Type: Inter, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif. Body 14px / 20px; headings 32 / 28 / 24 / 20 / 18 / 16px weight 600; small 12px.
Shape and size: radius 3px extra small, 6px small (buttons, inputs), 12px medium (cards), 16px large; control heights 32px (24 small, 40 large); 4px spacing grid; soft shadows 0 0 1px rgba(0,0,0,0.3), 0 4px 14px rgba(0,0,0,0.1) on popovers.
Components: Semi layout with a collapsible side Nav and header; cards with shadow on hover; solid / light (tinted fill) / borderless buttons; tables; tags (light fills); banners; tabs (line, card, button); avatars; Semi-style line icons drawn with inline SVG.`,
  },
  weui: {
    name: "WeUI (WeChat)",
    spec: `WeUI, the WeChat design language (light mode).
Color: brand green #07C160 (active #06AD56), link blue #576B95, warning red #FA5151, orange #FA9D3B; text rgba(0,0,0,0.9) primary, rgba(0,0,0,0.55) secondary, rgba(0,0,0,0.3) placeholder; page background #EDEDED, grouped cells #FFFFFF, separator rgba(0,0,0,0.1); button default background #F2F2F2.
Type: system font (-apple-system, "PingFang SC", "Microsoft YaHei", sans-serif). Body 17px; secondary 14px; small 12px; navigation title 17px weight 500.
Shape and size: buttons 48px tall with 8px radius and 17px weight 500 labels, usually full width with 16px side margins (primary green, default grey, warn red text); cells 56px rows in white groups on the grey page with hairline separators inset 16px; group titles 14px grey above groups; cards 12px radius; icons 24px.
Components: WeChat-style top bar (title centered, back arrow), cell lists with arrows and secondary values, switch (green when on), msg page (large icon, title, description, buttons), action sheet, dialogs with two text buttons separated by a hairline, toast in a dark rounded square, tab bar with green selected icon and label.`,
  },
  vant: {
    name: "Vant (Youzan mobile)",
    spec: `Vant 4 (Youzan mobile UI, light theme).
Color: primary #1989FA, success #07C160, danger #EE0A24, warning #FF976A, orange-red #EE0A24 for prices; text #323233, secondary #969799, disabled #C8C9CC; border #EBEDF0; page background #F7F8FA; cells #FFFFFF.
Type: -apple-system, "PingFang SC", "Helvetica Neue", Arial, sans-serif. Base 14px; cells 14px with 24px line height; titles 16px weight 500; prices bold with a smaller ¥ sign; small 12px.
Shape and size: radius 2px small, 4px default, 8px large (cards, popups top corners 16px), round 999px for buttons; buttons 44px (normal), 32px small, round or square; nav bar 46px; tab bar 50px; cells 44px with 16px padding; goods cards with image left and price red.
Components: NavBar, Cell groups (inset rounded variant), Grid of icon entries, Swipe banner, Tabs with an underline, Tag (plain, mark), Card for goods, Coupon list, SubmitBar (price left, red round button right), ActionBar, Stepper, Badge dots on icons, Tabbar; simple line icons drawn with inline SVG.`,
  },
  harmonyos: {
    name: "HarmonyOS Design (Huawei)",
    spec: `HarmonyOS Design (light mode).
Color: brand blue #0A59F7, emphasis text #0A59F7; text #182431 primary, rgba(24,36,49,0.6) secondary, rgba(24,36,49,0.4) tertiary; background #F1F3F5, cards #FFFFFF; divider rgba(0,0,0,0.05); success #41BA41, warning #ED6F21, alert #E84026.
Type: "HarmonyOS Sans", "HarmonyOS Sans SC", -apple-system, "PingFang SC", sans-serif. Large title 30px bold, title 20px weight 500, body 16px, secondary 14px, caption 12px.
Shape and size: large rounded cards 16–24px radius on the grey background with 16px margins; capsule buttons 40px tall (filled blue or light grey with blue text); list rows 48–64px inside cards; service widgets in a grid with rounded corners; generous 12–16px gaps.
Components: page title bar with a large title, rounded search field, service cards / widgets, grouped list cards with toggles and arrows, capsule tabs, bottom tab bar with icon and label, floating blue round button; clean line icons drawn with inline SVG.`,
  },
  polaris: {
    name: "Shopify Polaris",
    spec: `Shopify Polaris (current admin design).
Color: primary buttons near-black #303030 with a subtle top highlight; text #303030, secondary #616161, disabled #B5B5B5; page background #F1F1F1; cards #FFFFFF; border #E3E3E3; success #29845A (light #CDFEE1), caution #FFB800, critical #E51C00 (light #FEE9E8), info #00A0AC; link / interactive blue #005BD3.
Type: Inter, -apple-system, "Segoe UI", Roboto, sans-serif. Body 13px / 20px (bodyMd); headings 20px (headingLg) / 14px (headingSm) weight 650; small 12px.
Shape and size: cards 12px radius with a soft bevel shadow (0 1px 0 rgba(26,26,26,0.07), inset 0 -1px 0 rgba(0,0,0,0.13)); buttons and inputs 8px radius, 28–32px tall; badges pill shaped with light tinted fills; 12–16px card padding; dense admin layout.
Components: admin frame with a top bar and a left navigation on light grey, page header with title and actions, cards (Card, LegacyCard), IndexTable / DataTable with checkboxes, badges for status (Paid, Fulfilled), filters with search, empty states, tabs, banner; Polaris-style icons drawn with inline SVG.`,
  },
  primer: {
    name: "GitHub Primer",
    spec: `GitHub Primer (light theme).
Color: accent / links #0969DA, primary button green #1F883D (hover #1A7F37) with white text, danger #CF222E, attention #9A6700, done purple #8250DF; text #1F2328, muted #59636E; borders #D1D9E0 (muted #D1D9E0B3); canvas #FFFFFF, subtle #F6F8FA; header dark #24292F.
Type: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif; mono ui-monospace, SFMono-Regular. Body 14px / 1.5; titles 32 / 24 / 20 / 16px weight 600; small 12px.
Shape and size: radius 6px for buttons, inputs and boxes (12px for larger dialogs); buttons 32px tall (28 small); 1px borders everywhere; boxes with a grey header row (#F6F8FA) and hairline rows; spacing 4 / 8 / 16 / 24px.
Components: header bar, UnderlineNav tabs with counters, Box lists with rows, Labels (pill outlines with colored text), state labels (Open green, Merged purple), avatars, buttons (default grey, primary green, danger), BranchName chips, timeline, octicon-style line icons drawn with inline SVG.`,
  },
  atlassian: {
    name: "Atlassian Design System",
    spec: `Atlassian Design System (light theme, as in Jira and Confluence).
Color: brand / selected #0C66E4 (bold blue), subtle blue background #E9F2FF; text #172B4D, subtle #44546F, subtlest #626F86; neutral backgrounds #F7F8F9 / #F1F2F4; border rgba(9,30,66,0.14); success #22A06B, warning #E2B203, danger #C9372C, discovery purple #6E5DC6.
Type: "Atlassian Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif. Body 14px / 20px; headings 24 / 20 / 16px weight 653; small 12px.
Shape and size: radius 3–4px for buttons and inputs, 8px for cards and modals; buttons 32px tall (primary bold blue, default subtle grey, subtle text); lozenges (small uppercase status pills 11px bold); 8px spacing grid.
Components: top navigation with product switcher, sidebar navigation, board columns with issue cards (avatar, priority icon, story points), tables, lozenges, avatars, inline edit fields, flags (toasts), tabs; Atlassian-style icons drawn with inline SVG.`,
  },
  bootstrap: {
    name: "Bootstrap 5",
    spec: `Bootstrap 5 (default theme).
Color: primary #0D6EFD, secondary #6C757D, success #198754, danger #DC3545, warning #FFC107, info #0DCAF0; body text #212529, secondary text rgba(33,37,41,0.75); border #DEE2E6; light #F8F9FA; dark #212529.
Type: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", sans-serif. Base 16px / 1.5; headings h1 40px … h5 20px weight 500; display headings for heroes; lead paragraphs 20px weight 300; small 14px.
Shape and size: radius 0.375rem (6px) default, 0.25rem small, 0.5rem large, pill 50rem; buttons 38px tall (31 small, 48 large); inputs 38px; 12-column grid with 24px gutters; spacing scale 4 / 8 / 16 / 24 / 48px.
Components: navbar (light or dark), hero / jumbotron, cards with header and footer, list groups, badges, alerts, buttons (solid and outline), forms with floating labels, tables (striped, hover), pagination, breadcrumbs, accordions; Bootstrap Icons-style line icons drawn with inline SVG.`,
  },
};

// Generation skills: expert rules the visitor can switch on in the arena to
// push one quality further. Each is appended to the task as extra
// requirements; ids match SKILLS in src/features/arena/arena.js.
export const SKILLS = {
  motion: `Motion skill: give the screen purposeful, polished motion.
- Entrance: sections and cards fade and rise 8–16px into place with a 40–60ms stagger, 300–500ms, easing cubic-bezier(.2,.7,.2,1). Use an IntersectionObserver so content further down animates when it scrolls into view.
- Interaction: buttons scale to .97 when pressed; cards lift 2–4px with a deeper shadow on hover; tabs move a sliding indicator instead of jumping; drawers and modals slide and fade (200–300ms), with the backdrop fading separately.
- Feedback: numbers and progress rings count up once on first view; a toast slides in and out.
- Keep durations under 500ms, animate only transform and opacity, and wrap all motion in @media (prefers-reduced-motion: no-preference) so it is off for people who ask for less motion.`,
  components: `Component skill: build every component with its full set of states, like a production component library.
- Buttons: primary, secondary and ghost variants with default, hover, pressed, focus-visible, disabled and loading (spinner plus label) states; one consistent height scale.
- Inputs: label, placeholder, helper text, error state with message, and a focus ring; group related fields.
- Show at least one realistic non-happy state somewhere: an empty state with an illustration and an action, a skeleton loading row, or an inline error with a retry.
- Use consistent building blocks: badges, avatars, tags, segmented controls, tooltips on icon-only buttons, a toast for confirmations. Reuse the same component instead of restyling it per section.`,
  typography: `Typography skill: make the type do the design work.
- Use a clear type scale (ratio about 1.25) with at most two families; headings tight (line-height 1.1–1.2, slight negative tracking on large sizes), body 1.5–1.7.
- Limit body line length to 60–75 characters; use tabular figures for numbers, prices and tables.
- Build hierarchy with size, weight and color contrast, not with many colors; give each section one clear headline and a short supporting line.
- For Chinese text, avoid letter-spacing on body copy and keep line-height at least 1.6.`,
  layout: `Layout skill: clean structure and generous rhythm.
- Use an 8px spacing scale and a 12-column grid (desktop) with consistent gutters; align everything to it.
- Give sections a steady vertical rhythm (64–120px between sections on desktop) and group related items closely (proximity).
- One clear focal point per section and one primary call to action per screen; secondary actions are visually quieter.
- Prefer asymmetric, editorial compositions over identical card rows where the content allows; make sure nothing feels crowded at 390px.`,
  color: `Color skill: a deliberate, accessible palette.
- Follow 60-30-10: a neutral base, a supporting tone and one accent used only for primary actions and key highlights.
- Tint neutrals slightly toward the brand hue instead of pure gray; use the design system's semantic colors for success, warning and error.
- Text contrast at least 4.5:1 (3:1 for large text); never put body text on busy photos without an overlay.
- Use soft tinted surfaces to separate areas instead of heavy borders.`,
  a11y: `Accessibility skill: usable by everyone.
- Semantic HTML: header, nav, main, section with headings in order, button for actions and a for links, label for every input, alt text for every meaningful image.
- Touch targets at least 44×44px; visible focus rings on every interactive element; keyboard support for tabs (arrow keys), menus and dialogs (Escape closes, focus returns).
- Use aria-pressed, aria-expanded, aria-selected and aria-live where state changes; never rely on color alone to convey state.`,
  delight: `Micro-interaction skill: small moments that make the screen feel alive and crafted.
- Add 3–5 tasteful details, for example: a heart or bookmark that pops and fills when tapped, a copy button that turns into a check, a progress bar that fills on completion, a like counter that ticks up, a pull of the magnetic primary button toward the cursor, a confetti-free success check animation.
- Each detail must respond to a real action, finish in under 600ms and respect prefers-reduced-motion.`,
};
const MAX_SKILLS = 4;

const SYSTEM_PROMPT = `You are a senior product designer and front-end engineer working in the ONDesign design arena.
You produce ONE complete, self-contained HTML document for the screen the user describes, strictly in the design system given below.

Output rules:
- Reply with the HTML document only: start with <!doctype html> and end with </html>. No markdown fences, no explanation.
- All CSS goes in one <style> element.
- Make the screen interactive like a real prototype: add ONE small inline <script> at the end of <body> (plain JavaScript, about 80 lines at most, or about 140 when a motion or micro-interaction skill is requested) so controls work: tabs and segmented controls switch, switches and checkboxes toggle, menus, dropdowns, modals and drawers open and close, accordions expand, carousels move, forms show validation, and every button gives visible feedback (for actions with no real target, such as 下载简历 / Download CV, show a small toast like 「简历下载已开始（演示）」). Prefer native controls (checkbox switches, <details>) where they are enough. No external scripts, no network requests (fetch, XHR, WebSocket), no alert/confirm/prompt, no storage APIs, no timers that run forever.
- You may load only Google Fonts with a <link> tag, and photos from the list below. No other external files.
- Where a real photo makes the screen better (avatars, food, products, places, hero images), use <img> from the photo list below, choosing ones whose description fits; set width/height or aspect-ratio, object-fit: cover and a meaningful alt. Change the w= value to the size you need. Never invent other image URLs. Draw icons, charts and illustrations with inline SVG or CSS.
- Give every button and link visible :hover, :active (pressed) and :focus-visible states, so the design feels clickable even without JavaScript.
- Use realistic content in the user's language (Chinese or English as stated). No lorem ipsum.
- Make it responsive: it must look right at 390px and at 1280px wide, without horizontal scrolling.
- Keep it focused: one screen, at most about 350 lines.
- Follow the design system's colors, type, shapes and components exactly; it should be recognizable as that system at a glance.

Photo list (Unsplash, free to use):
${PHOTO_PROMPT}`;

// Returns { systemId, messages } for DeepSeek, or a string error code.
export function buildRequest(body) {
  const systemId = body?.system;
  const system = DESIGN_SYSTEMS[systemId];
  if (!system) return "unknown_system";
  const image = readImage(body.image);
  if (image.startsWith("!")) return image.slice(1);
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt && !image) return "missing_prompt";
  if (prompt.length > MAX_PROMPT_CHARS) return "prompt_too_long";
  const feedback = Array.isArray(body.feedback) ? body.feedback.filter((item) => typeof item === "string" && item.trim()) : [];
  if (feedback.length > MAX_FEEDBACK) return "too_many_rounds";
  if (feedback.some((item) => item.length > MAX_PROMPT_CHARS)) return "prompt_too_long";
  const base = typeof body.base === "string" ? body.base : "";
  if (base.length > MAX_BASE_CHARS) return "base_too_long";
  const language = body.language === "en" ? "English" : "Simplified Chinese";
  // Unknown ids are ignored, so older pages and new skills stay compatible.
  const skills = Array.isArray(body.skills) ? [...new Set(body.skills.filter((id) => Object.hasOwn(SKILLS, id)))].slice(0, MAX_SKILLS) : [];
  // "web" (default) or "mobile": what kind of screen the visitor wants.
  const device = body.device === "mobile" ? "mobile" : "web";
  const target = device === "web"
    ? "Target: a desktop website page designed for 1280px wide. Use a web layout: a top navigation bar or a sidebar, a wide content area with multiple columns where the content allows, and web-sized controls. It must still adapt to a 390px phone width. For Apple HIG, use Apple's web/macOS look rather than an iPhone screen."
    : "Target: a mobile app screen designed for 390px wide, like a phone app: app bar at the top, single-column content and mobile navigation such as a bottom tab bar.";

  let task = `Design system: ${system.name}\n\n${system.spec}\n\nContent language: ${language}.\n\n${target}\n\nThe screen to design:\n${prompt || "The screen shown in the attached screenshot."}`;
  if (skills.length) task += `\n\nGeneration skills to apply on top of the design system (they never override its colors, type or components):\n\n${skills.map((id) => SKILLS[id]).join("\n\n")}`;
  if (feedback.length) task += `\n\nChanges the user asked for, oldest first (apply all of them, the latest wins on conflicts):\n${feedback.map((item, index) => `${index + 1}. ${item}`).join("\n")}`;
  if (base) {
    const baseSystem = DESIGN_SYSTEMS[body.baseSystem]?.name || "another design system";
    task += `\n\nThe user picked this design (made in ${baseSystem}) as the best so far. Keep its structure, sections and content, apply the changes above, and restyle it completely in ${system.name}:\n${base}`;
  }
  if (image) {
    task += base
      ? "\n\nThe user attached a screenshot with their latest change request. Use it as a visual reference for that change only, drawn in the design system above."
      : `\n\nThe user attached a screenshot. Use it as the reference for what the screen contains and how it is organised: sections, hierarchy, content and controls. Do not copy its visual style; redraw everything in ${system.name}.`;
  }
  return {
    systemId,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: image ? [{ type: "text", text: task }, { type: "image_url", image_url: { url: image } }] : task },
    ],
  };
}

// Strip anything before <!doctype / <html and drop external scripts, meta refresh
// and <base>, as defense in depth for the sandboxed previews.
export function cleanHtml(text) {
  const start = text.search(/<!doctype html|<html/i);
  let html = start >= 0 ? text.slice(start) : text;
  const end = html.toLowerCase().lastIndexOf("</html>");
  if (end >= 0) html = html.slice(0, end + "</html>".length);
  // Inline scripts stay (previews run them in an isolated sandbox with a strict
  // CSP); external scripts never load.
  return html.replace(/<script\b[^>]*\bsrc\s*=[^>]*>[\s\S]*?(<\/script\s*>|$)/gi, "").replace(/<meta[^>]+http-equiv\s*=\s*["\']?refresh[^>]*>/gi, "").replace(/<base\b[^>]*>/gi, "").replace(/```/g, "");
}

export default async function handler(req, res) {
  const body = guard(req, res, rateLimited);
  if (!body) return undefined;
  const request = buildRequest(body);
  if (typeof request === "string") return res.status(400).json({ error: request });
  return streamCompletion(res, {
    label: "design-arena",
    tag: "arena",
    messages: request.messages,
    options: { temperature: 0.7, max_tokens: 16000 },
  });
}
