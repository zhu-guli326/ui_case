// Design arena page (arena.html).
// A chat-style arena: the visitor describes a screen (text, a screenshot, or
// both), and each design system they chose (1–3) answers with one design,
// streamed in parallel from /api/design-arena. Picking a card turns the next
// message into a change request for that design. Conversations live in the
// tab's sessionStorage and are listed in the sidebar. Designs render in
// sandboxed iframes without scripts.

import { screenshotToDataUrl, imageFromPaste, imageFromDrop } from "../../core/media/screenshot.js";
import { recolor, canRecolor } from "./recolor.js";

const ENDPOINT = "./api/design-arena";
const STORAGE_KEY = "ondesign-arena-session";
const SYSTEMS_KEY = "ondesign-arena-systems";
const DEVICE_KEY = "ondesign-arena-device";
const SKILLS_KEY = "ondesign-arena-skills";
const MAX_SKILLS = 4;
// Web designs are previewed at this width and scaled down to fit their card.
const WEB_WIDTH = 1280;
const MAX_SYSTEMS = 3;
const MAX_CONVERSATIONS = 8;
const PAINT_MS = 700;
const MARK = "./assets/branding/ondesign-mark.png";

// Generation skills: extra expert rules for the AI. The ids match SKILLS in
// api/design-arena.js. Motion and component states are on by default.
const SKILLS = [
  { id: "motion", icon: "M3 12c3-6 6-6 9 0s6 6 9 0", zh: ["动效", "入场错落、悬停按压、滑动指示器、数字滚动，尊重减少动态效果设置"], en: ["Motion", "Staggered entrances, hover and press, sliding indicators, count-ups; respects reduced motion"] },
  { id: "components", icon: "M4 5h16v5H4zM4 14h7v5H4zM15 14h5v5h-5z", zh: ["组件状态", "按钮、输入框的全部状态，加上空状态、骨架屏、错误重试和提示条"], en: ["Component states", "Every button and input state, plus empty, skeleton, error-retry and toast"] },
  { id: "delight", icon: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z", zh: ["微交互", "收藏弹跳、复制变勾、进度填满等 3–5 个有回应的小细节"], en: ["Micro-interactions", "3–5 responsive details: bouncy saves, copy-to-check, filling progress"] },
  { id: "typography", icon: "M4 19 9 5l5 14M6 14h6M15 19v-6a3 3 0 0 1 6 0v6M15 16h6", zh: ["排版", "清晰字号阶梯、舒适行长、等宽数字，用字重和灰度拉开层级"], en: ["Typography", "A clear type scale, comfortable line length, tabular numbers, hierarchy from weight and tone"] },
  { id: "layout", icon: "M4 4h16v16H4zM4 10h16M10 10v10", zh: ["布局留白", "8px 间距、12 栏网格、稳定的区块节奏，每屏一个主操作"], en: ["Layout & spacing", "8px spacing, 12-column grid, steady section rhythm, one primary action"] },
  { id: "color", icon: "M12 3a9 9 0 1 0 0 18zM12 3a9 9 0 0 1 0 18", zh: ["配色", "60-30-10 比例、带色调的中性色、对比度达标"], en: ["Color", "60-30-10 balance, tinted neutrals, accessible contrast"] },
  { id: "a11y", icon: "M12 4.5a1.5 1.5 0 1 0 0 .01M5 8l7 2 7-2M12 10v4l-3 6M12 14l3 6", zh: ["无障碍", "语义标签、44px 点击区域、键盘操作和焦点环"], en: ["Accessibility", "Semantic HTML, 44px targets, keyboard support and focus rings"] },
];
const DEFAULT_SKILLS = ["motion", "components"];

// The ids match DESIGN_SYSTEMS in api/design-arena.js.
// group: "global" | "china" | "mobile" (headings in the picker).
const SYSTEMS = [
  // legacyPrimary: designs made before Material 3 switched from the purple baseline theme.
  { id: "material3", group: "global", name: "Material 3", org: "Google", swatches: ["#0B57D0", "#D3E3FD", "#F0F4F9", "#146C2E"], legacyPrimary: "#6750A4", zh: "Google 产品同款：蓝色调层级、胶囊按钮、圆润卡片", en: "Google's product palette: blue tonal layers, pill buttons, rounded cards" },
  { id: "fluent", group: "global", name: "Fluent 2", org: "Microsoft", swatches: ["#0F6CBD", "#EBF3FC", "#242424", "#FAFAFA"], zh: "Segoe 字体、柔和层次、品牌蓝", en: "Segoe type, soft depth, brand blue" },
  { id: "carbon", group: "global", name: "Carbon", org: "IBM", swatches: ["#0F62FE", "#161616", "#F4F4F4", "#DA1E28"], zh: "直角、IBM Plex 字体、严谨网格", en: "Square corners, IBM Plex, a strict grid" },
  { id: "shadcn", group: "global", name: "shadcn/ui", org: "shadcn", swatches: ["#09090B", "#71717A", "#E4E4E7", "#FFFFFF"], zh: "黑白极简：细边框卡片、克制的颜色", en: "Monochrome minimal: hairline cards, restrained color" },
  { id: "chakra", group: "global", name: "Chakra UI", org: "Chakra", swatches: ["#3182CE", "#319795", "#805AD5", "#1A202C"], zh: "友好的圆角、清晰的间距与阴影", en: "Friendly radii, clear spacing and shadows" },
  { id: "polaris", group: "global", name: "Polaris", org: "Shopify", swatches: ["#303030", "#29845A", "#F1F1F1", "#005BD3"], zh: "电商后台：黑色主按钮、立体卡片、状态徽章", en: "Commerce admin: black buttons, bevelled cards, status badges" },
  { id: "primer", group: "global", name: "Primer", org: "GitHub", swatches: ["#1F883D", "#0969DA", "#8250DF", "#F6F8FA"], zh: "开发者风格：细边框盒子、绿色主按钮、标签", en: "Developer style: bordered boxes, green primary, labels" },
  { id: "atlassian", group: "global", name: "Atlassian", org: "Atlassian", swatches: ["#0C66E4", "#22A06B", "#6E5DC6", "#F7F8F9"], zh: "协作工具：看板卡片、状态标签、蓝色主色", en: "Team tools: board cards, lozenges, bold blue" },
  { id: "bootstrap", group: "global", name: "Bootstrap 5", org: "Bootstrap", swatches: ["#0D6EFD", "#198754", "#DC3545", "#F8F9FA"], zh: "经典网页：导航栏、栅格、卡片和表单", en: "Classic web: navbar, grid, cards and forms" },
  { id: "antd", group: "china", name: "Ant Design", org: "Ant Group", swatches: ["#1677FF", "#52C41A", "#FAAD14", "#F5F5F5"], zh: "企业级后台：紧凑、信息密度高、蓝色主色", en: "Enterprise apps: compact, dense, blue primary" },
  { id: "elementplus", group: "china", name: "Element Plus", org: "Element", swatches: ["#409EFF", "#67C23A", "#E6A23C", "#F56C6C"], zh: "中后台常用：表单、表格、蓝色主色", en: "Admin staple: forms, tables, blue primary" },
  { id: "arco", group: "china", name: "Arco Design", org: "ByteDance", swatches: ["#165DFF", "#00B42A", "#FF7D00", "#F2F3F5"], zh: "字节系后台：简洁蓝、浅灰填充、4px 圆角", en: "ByteDance admin: clean blue, grey fills, 4px radius" },
  { id: "tdesign", group: "china", name: "TDesign", org: "Tencent", swatches: ["#0052D9", "#2BA471", "#E37318", "#F3F3F3"], zh: "腾讯企业风格：深蓝品牌色、规整的中后台", en: "Tencent enterprise: deep brand blue, orderly admin" },
  { id: "semi", group: "china", name: "Semi Design", org: "Douyin", swatches: ["#0064FA", "#3BB346", "#FC8800", "#F7F8FA"], zh: "抖音系：浅色填充按钮、柔和阴影、圆润卡片", en: "Douyin style: light-fill buttons, soft shadows, round cards" },
  { id: "apple", group: "mobile", name: "iOS", org: "Apple HIG", swatches: ["#007AFF", "#34C759", "#FF9500", "#F2F2F7"], zh: "iPhone 原生风格：大标题、分组列表、系统蓝（网页模式用 Mac 风格）", en: "Native iPhone: large titles, grouped lists, system blue (Mac look on the web)" },
  { id: "weui", group: "mobile", name: "WeUI", org: "WeChat", swatches: ["#07C160", "#576B95", "#FA5151", "#EDEDED"], zh: "微信风格：绿色主按钮、分组列表、灰色底", en: "WeChat style: green buttons, grouped cells, grey page" },
  { id: "vant", group: "mobile", name: "Vant", org: "Youzan", swatches: ["#1989FA", "#EE0A24", "#07C160", "#F7F8FA"], zh: "移动电商：商品卡、红色价格、圆形按钮", en: "Mobile commerce: goods cards, red prices, round buttons" },
  { id: "harmonyos", group: "mobile", name: "HarmonyOS", org: "Huawei", swatches: ["#0A59F7", "#41BA41", "#ED6F21", "#F1F3F5"], zh: "鸿蒙风格：大圆角卡片、胶囊按钮、服务卡片", en: "HarmonyOS: large rounded cards, capsule buttons, widgets" },
];
const GROUPS = ["global", "china", "mobile"];
const DEFAULT_SYSTEMS = ["material3", "antd", "shadcn"];
// Main-color switch under each finished card; null keeps the system's own color.
const PALETTE = [null, "#2563EB", "#16A34A", "#0D9488", "#EA580C", "#DB2777", "#7C3AED"];
const systemById = (id) => SYSTEMS.find((system) => system.id === id);
const systemName = (id) => systemById(id)?.name || id;
// The HTML a card shows, downloads and passes on: instantly recolored when the
// visitor picked a main color (unless that color was generated in already).
const primaryOf = (systemId, html = "") => {
  const system = systemById(systemId);
  return system?.legacyPrimary && html.toLowerCase().includes(system.legacyPrimary.toLowerCase()) ? system.legacyPrimary : system?.swatches[0] || "";
};
const designHtml = (result, systemId) => (result?.color && !result.colorBaked ? recolor(result.html, primaryOf(systemId, result.html), result.color) : result?.html || "");
const roundSystems = (round) => (round.systems?.length ? round.systems : DEFAULT_SYSTEMS).map(systemById).filter(Boolean);

const ICONS = {
  expand: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
  copyCode: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  retry: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const copy = {
  zh: {
    pageTitle: "设计竞技场 · ONDesign",
    description: "ONDesign 设计竞技场：用一句话或一张截图描述界面，选 Material 3、Ant Design、shadcn/ui、Apple、Fluent、Carbon 等设计系统并排生成，挑一个继续对话修改。",
    title: "今天想设计什么界面？",
    lead: "用一句话或一张截图描述界面，选 1 到 3 个设计系统并排生成。挑一个最接近的，接着说要改什么。",
    arena: "设计竞技场",
    newChat: "新设计",
    history: "最近",
    historyEmpty: "你的设计会显示在这里，关闭标签页后清除。",
    promptLabel: "描述你想设计的界面",
    placeholder: "描述一个界面，或粘贴、拖入一张截图…",
    placeholderRefine: (name) => `告诉我 ${name} 这版还要怎么改…`,
    dropHint: "松开即可上传截图",
    systemsLabel: "选择要对比的设计系统",
    groups: { global: "国际", china: "国内", mobile: "移动端" },
    deviceWeb: "网页",
    deviceMobile: "手机",
    switchedWeb: "你要的是网页，已切换为网页设计",
    switchLabel: "切换要查看的版本",
    switchedMobile: "你要的是手机界面，已切换为手机设计",
    systemsHint: (n) => `已选 ${n} / ${MAX_SYSTEMS}，最多同时对比 ${MAX_SYSTEMS} 个`,
    systemsLimit: `最多选 ${MAX_SYSTEMS} 个，先取消一个再选`,
    skillsButton: "技能",
    skillsLabel: "生成技能",
    skillsLead: "打开后，AI 生成时会额外遵守这些专业规则，让效果更进一步。",
    skillsHint: (n) => n ? `已开启 ${n} / ${MAX_SKILLS} 个，下一次生成和修改时生效` : "未开启技能，只按设计系统生成",
    skillsLimit: `最多同时开启 ${MAX_SKILLS} 个，先关掉一个`,
    send: "发送",
    stop: "停止生成",
    note: "你输入的文字和截图会发送给 DeepSeek 的模型生成设计。",
    noteLink: "隐私说明",
    examples: [
      { title: "咖啡店会员首页", text: "独立咖啡店的会员积分 App 首页：显示我的积分、离下一杯免费还差几点、两张优惠券和扫码付款按钮。" },
      { title: "团队项目看板", text: "小团队的项目管理看板：按“待办 / 进行中 / 已完成”分列的任务卡片，顶部有筛选和新建任务按钮。" },
      { title: "个人作品集首页", text: "产品设计师的个人作品集首页：简短自我介绍、三个精选项目卡片和联系方式。" },
      { title: "健身打卡今日页", text: "健身打卡 App 的今日页：今日运动目标进度环、本周打卡日历和推荐训练课程。" },
    ],
    imageOnly: "按这张截图设计这个界面。",
    untitled: "截图设计",
    working: (names) => `正在按 ${names} 生成…`,
    answered: (names) => `按 ${names} 各生成了一版。选一版进入专注优化，之后的修改只作用于它。`,
    context: (name, n) => `专注优化第 ${n} 轮的 ${name}，其他版本不再继续`,
    focusContext: (name) => `正在专注优化 ${name}，修改只作用于这一版`,
    focusedWorking: (name) => `正在按你的修改更新 ${name}…`,
    focusedLead: (name) => `已按你的修改更新 ${name}。继续说还要改什么。`,
    exitFocus: "结束专注，回到多版对比",
    round: (n) => `第 ${n} 轮`,
    roundOf: (n, text) => `第 ${n} 轮 · ${text}`,
    status: { waiting: "等待开始", streaming: "正在生成", done: "完成", cut: "生成被截断", error: "生成失败" },
    chars: (n) => `已生成 ${n.toLocaleString()} 字符`,
    pick: "专注优化这版",
    colorLabel: "主色",
    colorNames: ["原色", "蓝", "绿", "青", "橙", "玫红", "紫"],
    colorRegenerate: "黑白风格没有主色可换，会按这个颜色重新生成这一版",
    colorCustom: "自定义颜色",
    colorChange: (color) => `把主色换成 ${color}，其余保持不变。`,
    picked: "已选中",
    expand: "放大预览",
    copyCode: "复制代码",
    copied: "已复制代码",
    download: "下载 HTML",
    retry: "重试",
    close: "关闭",
    imageTooBig: "图片太大了，请换一张 15 MB 以内的截图。",
    imageUnreadable: "这张图片打不开，请换 PNG、JPG 或 WebP 格式。",
    openHistory: "打开设计记录",
    closeHistory: "关闭设计记录",
    errors: {
      not_configured: "设计竞技场还没有在这个网站上启用（服务器缺少 DeepSeek API key）。",
      invalid_key: "DeepSeek 拒绝了服务器上的 API key。请检查 key 是否正确、是否已被删除。",
      rate_limited: "生成得太频繁了，请等几分钟再试。",
      busy: "现在使用的人有点多，请稍后重试。",
      out_of_credit: "模型账户余额不足，暂时无法生成。",
      prompt_too_long: "描述太长了，请控制在 1500 字以内。",
      too_many_rounds: "这一版已经改了很多次了，请开始新设计。",
      image_too_large: "截图太大了，请换一张小一点的。",
      bad_image: "这张截图无法识别，请换 PNG、JPG 或 WebP 格式。",
      network: "连不上服务器，请检查网络后重试。",
      no_api: (status) => `请求没有到达本站的 AI 服务器（HTTP ${status}）。如果开着 VPN、代理或广告拦截插件，请关掉后重试；在自己电脑上运行时请用 npm run dev 启动。`,
      default: "这一版没有生成成功，请重试。",
    },
  },
  en: {
    pageTitle: "Design arena · ONDesign",
    description: "ONDesign design arena: describe a screen in a sentence or a screenshot, generate it side by side in design systems such as Material 3, Ant Design, shadcn/ui, Apple, Fluent and Carbon, then pick one and keep refining in a chat.",
    title: "What do you want to design today?",
    lead: "Describe a screen in a sentence or a screenshot and get it in one to three design systems side by side. Pick the closest one, then say what to change.",
    arena: "Design arena",
    newChat: "New design",
    history: "Recent",
    historyEmpty: "Your designs appear here and are cleared when you close the tab.",
    promptLabel: "Describe the screen you want to design",
    placeholder: "Describe a screen, or paste or drop a screenshot…",
    placeholderRefine: (name) => `Tell me what to change in this ${name} version…`,
    dropHint: "Drop to upload the screenshot",
    systemsLabel: "Choose the design systems to compare",
    groups: { global: "International", china: "China", mobile: "Mobile" },
    deviceWeb: "Web",
    deviceMobile: "Phone",
    switchedWeb: "You asked for a web page, so this is designed for the web",
    switchLabel: "Choose the version to view",
    switchedMobile: "You asked for a phone screen, so this is designed for phones",
    systemsHint: (n) => `${n} of ${MAX_SYSTEMS} selected. Compare up to ${MAX_SYSTEMS} at once`,
    systemsLimit: `You can pick up to ${MAX_SYSTEMS}. Deselect one first`,
    skillsButton: "Skills",
    skillsLabel: "Generation skills",
    skillsLead: "When on, the AI follows these expert rules on top of the design system to push the result further.",
    skillsHint: (n) => n ? `${n} of ${MAX_SKILLS} on. Used from the next design or change` : "No skills on: designs follow the design system only",
    skillsLimit: `Up to ${MAX_SKILLS} at once. Turn one off first`,
    send: "Send",
    stop: "Stop generating",
    note: "Your text and screenshots are sent to DeepSeek's model to generate the designs.",
    noteLink: "Privacy",
    examples: [
      { title: "Coffee loyalty home", text: "Home screen of an independent coffee shop's loyalty app: my points, how many points until the next free drink, two coupons and a scan-to-pay button." },
      { title: "Team project board", text: "A small team's project board: task cards in To do / In progress / Done columns, with filters and a New task button at the top." },
      { title: "Portfolio home", text: "A product designer's portfolio home page: a short intro, three featured project cards and contact details." },
      { title: "Fitness today screen", text: "Today screen of a fitness tracking app: a progress ring for today's goal, this week's check-in calendar and recommended workouts." },
    ],
    imageOnly: "Design the screen in this screenshot.",
    untitled: "Screenshot design",
    working: (names) => `Generating in ${names}…`,
    answered: (names) => `Here is one version each in ${names}. Focus on one, and later changes apply to it alone.`,
    context: (name, n) => `Focusing on the ${name} version from round ${n}; the others stop here`,
    focusContext: (name) => `Focused on ${name}: changes apply to this version only`,
    focusedWorking: (name) => `Updating ${name} with your changes…`,
    focusedLead: (name) => `${name} is updated with your changes. Tell me what else to change.`,
    exitFocus: "Stop focusing and compare versions again",
    round: (n) => `Round ${n}`,
    roundOf: (n, text) => `Round ${n} · ${text}`,
    status: { waiting: "Waiting", streaming: "Generating", done: "Done", cut: "Cut off", error: "Failed" },
    chars: (n) => `${n.toLocaleString()} characters so far`,
    pick: "Focus on this one",
    colorLabel: "Main color",
    colorNames: ["Original", "Blue", "Green", "Teal", "Orange", "Pink", "Purple"],
    colorRegenerate: "This black-and-white style has no main color to swap, so this version is regenerated in that color",
    colorCustom: "Custom color",
    colorChange: (color) => `Change the main color to ${color} and keep everything else.`,
    picked: "Picked",
    expand: "Enlarge",
    copyCode: "Copy code",
    copied: "Code copied",
    download: "Download HTML",
    retry: "Try again",
    close: "Close",
    imageTooBig: "That image is too large. Use a screenshot under 15 MB.",
    imageUnreadable: "That image can't be opened. Use a PNG, JPG or WebP.",
    openHistory: "Open design history",
    closeHistory: "Close design history",
    errors: {
      not_configured: "The design arena is not switched on for this site yet (the server has no DeepSeek API key).",
      invalid_key: "DeepSeek rejected the server's API key. Check that the key is correct and hasn't been deleted.",
      rate_limited: "Too many generations in a short time. Wait a few minutes and try again.",
      busy: "A lot of people are generating right now. Try again shortly.",
      out_of_credit: "The model account is out of credit, so generation is paused.",
      prompt_too_long: "That description is too long. Keep it under 1,500 characters.",
      too_many_rounds: "This version has had a lot of changes. Start a new design.",
      image_too_large: "That screenshot is too large. Try a smaller one.",
      bad_image: "That screenshot can't be read. Use a PNG, JPG or WebP.",
      network: "Can't reach the server. Check your connection and try again.",
      no_api: (status) => `The request didn't reach this site's AI server (HTTP ${status}). If a VPN, proxy or ad blocker is on, turn it off and try again; to run it on your own computer, start it with npm run dev.`,
      default: "This version didn't generate. Try again.",
    },
  },
};

const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let language = "zh";
const t = () => copy[language];

// store = { conversations: [{ id, title, pick: { roundId, systemId } | null, rounds: [round] }], activeId }
// round = { id, text, image, prompt, feedback: [], base, baseSystem, systems: [], results: { [systemId]: { status, html, error } } }
let store = readStore();
let selectedSystems = readSelectedSystems();
let device = readDevice();
let selectedSkills = readSelectedSkills();
let pendingImage = null;
const controllers = new Map(); // `${roundId}:${systemId}` → AbortController
const paintTimers = new Map();
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const active = () => store.conversations.find((conversation) => conversation.id === store.activeId) || null;
const isBusy = () => controllers.size > 0;

// ---- Storage ---------------------------------------------------------------
function readStore() {
  try {
    let saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    // Earlier versions stored a bare array of rounds; keep them as one conversation.
    if (Array.isArray(saved)) {
      saved = saved.length ? { activeId: "restored", conversations: [{ id: "restored", title: saved[0].prompt || "", pick: null, rounds: saved.map((round, index) => ({ ...round, id: round.id || `restored-${index}`, text: round.feedback?.length ? round.feedback.at(-1) : round.prompt })) }] } : null;
    }
    if (!saved || !Array.isArray(saved.conversations)) return { conversations: [], activeId: null };
    // A reload interrupts any stream; mark unfinished cards so they can be retried.
    saved.conversations.forEach((conversation) => conversation.rounds.forEach((round) => Object.values(round.results || {}).forEach((result) => {
      if (result.status === "streaming" || result.status === "waiting") result.status = result.html ? "cut" : "error";
    })));
    return saved;
  } catch {
    return { conversations: [], activeId: null };
  }
}
function saveStore() {
  // sessionStorage holds about 5 MB; drop the oldest conversations, then
  // stored screenshots, until the session fits.
  const trimmed = { ...store, conversations: [...store.conversations] };
  for (let attempt = 0; attempt < 12; attempt += 1) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      return;
    } catch {
      const oldest = trimmed.conversations.findLastIndex((conversation) => conversation.id !== store.activeId);
      if (oldest >= 0) trimmed.conversations.splice(oldest, 1);
      else trimmed.conversations = trimmed.conversations.map((conversation) => ({ ...conversation, rounds: conversation.rounds.map((round) => ({ ...round, image: null })) }));
    }
  }
}
function readSelectedSystems() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SYSTEMS_KEY) || "null");
    const valid = Array.isArray(saved) ? saved.filter((id) => systemById(id)).slice(0, MAX_SYSTEMS) : [];
    return valid.length ? valid : [...DEFAULT_SYSTEMS];
  } catch {
    return [...DEFAULT_SYSTEMS];
  }
}
function readSelectedSkills() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SKILLS_KEY) || "null");
    return Array.isArray(saved) ? saved.filter((id) => SKILLS.some((skill) => skill.id === id)).slice(0, MAX_SKILLS) : [...DEFAULT_SKILLS];
  } catch {
    return [...DEFAULT_SKILLS];
  }
}
function readDevice() {
  try { return sessionStorage.getItem(DEVICE_KEY) === "mobile" ? "mobile" : "web"; } catch { return "web"; }
}
function setDevice(next) {
  device = next === "mobile" ? "mobile" : "web";
  try { sessionStorage.setItem(DEVICE_KEY, device); } catch {}
  document.querySelectorAll("[data-device]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.device === device)));
}
function saveSelectedSystems() {
  try { sessionStorage.setItem(SYSTEMS_KEY, JSON.stringify(selectedSystems)); } catch {}
}

// Same cleanup as the server: keep the document, drop fences and scripts.
function cleanHtml(text) {
  const marker = text.lastIndexOf("<!--arena:");
  let html = marker >= 0 ? text.slice(0, marker) : text;
  const start = html.search(/<!doctype html|<html/i);
  if (start >= 0) html = html.slice(start);
  const end = html.toLowerCase().lastIndexOf("</html>");
  if (end >= 0) html = html.slice(0, end + 7);
  // Also drop meta refresh and <base>, which could make a preview load another page.
  // Inline scripts stay: they make the design interactive inside the sandbox.
  return html.replace(/<script\b[^>]*\bsrc\s*=[^>]*>[\s\S]*?(<\/script\s*>|$)/gi, "").replace(/<meta[^>]+http-equiv\s*=\s*["\']?refresh[^>]*>/gi, "").replace(/<base\b[^>]*>/gi, "").replace(/```/g, "");
}

// Every displayed design gets this guard: a strict CSP (no network, images
// only from Unsplash, Google Fonts only) and a small script that cancels
// navigation (links scroll within the page at most), blocks form submits and
// reports the scroll position so a repaint can restore it. The frames run
// scripts with an opaque origin ("allow-scripts" without "allow-same-origin"),
// so a design can never reach this page, its storage or the visitor's data.
const PREVIEW_GUARD = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src https://images.unsplash.com data: blob:; media-src 'none'; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'">
<script>(()=>{document.addEventListener("click",(e)=>{const a=e.target.closest&&e.target.closest("a[href],area[href]");if(!a)return;e.preventDefault();const h=a.getAttribute("href")||"";if(h.length>1&&h[0]==="#"){const t=document.getElementById(decodeURIComponent(h.slice(1)));if(t)t.scrollIntoView({behavior:"smooth"});}},true);document.addEventListener("submit",(e)=>e.preventDefault(),true);let y=-1;addEventListener("scroll",()=>{if(Math.abs(scrollY-y)>2){y=scrollY;parent.postMessage({arena:"scroll",y},"*");}},{passive:true});addEventListener("message",(e)=>{if(e.source===parent&&e.data&&e.data.arena==="restore")scrollTo(0,e.data.y);});})();</script>`;
function guarded(html) {
  if (!html) return html;
  const head = html.match(/<head[^>]*>/i);
  if (head) return html.replace(head[0], `${head[0]}${PREVIEW_GUARD}`);
  const root = html.match(/<html[^>]*>/i);
  return root ? html.replace(root[0], `${root[0]}<head>${PREVIEW_GUARD}</head>`) : PREVIEW_GUARD + html;
}
// The frame that sent a scroll report keeps the position for the next repaint.
addEventListener("message", (event) => {
  if (event.data?.arena !== "scroll") return;
  const frame = [...document.querySelectorAll("iframe[data-frame]")].find((item) => item.contentWindow === event.source);
  if (frame) frame.dataset.scrollY = String(Math.max(0, Number(event.data.y) || 0));
});

// Thumbnails stay script-free and same-origin; links in them are cancelled here.
function freezeFrame(frame) {
  try {
    const doc = frame.contentDocument;
    if (!doc || doc.documentElement.dataset.frozen) return;
    doc.documentElement.dataset.frozen = "1";
    doc.addEventListener("click", (event) => { if (event.target.closest?.("a, area")) event.preventDefault(); }, true);
    doc.addEventListener("submit", (event) => event.preventDefault(), true);
  } catch {}
}

// A server error code, or no_api when something else (a 404 page, a proxy)
// answered; the HTTP status is shown so the cause can be traced.
function errorText(result) {
  const message = t().errors[result.error] || t().errors.default;
  return typeof message === "function" ? message(result.httpStatus || "?") : message;
}

// ---- Rendering -------------------------------------------------------------
function cardMarkup(round, system) {
  const key = `${round.id}:${system.id}`;
  const text = t();
  const tool = (name, attr) => `<button type="button" class="arena-tool" ${attr}="${key}" aria-label="${escapeHtml(text[name])}" title="${escapeHtml(text[name])}">${icon(name)}</button>`;
  return `<article class="arena-card" data-card="${key}">
    <header class="arena-card-head">
      <span class="arena-card-dots" aria-hidden="true">${system.swatches.slice(0, 3).map((color) => `<i style="background:${color}"></i>`).join("")}</span>
      <strong>${escapeHtml(system.name)}</strong>
      <span class="arena-status" data-status></span>
    </header>
    <div class="arena-frame" data-device="${round.device === "web" ? "web" : "mobile"}">
      <iframe sandbox="allow-scripts" title="${escapeHtml(system.name)}" class="is-front" data-frame></iframe>
      <iframe sandbox="allow-scripts" title="${escapeHtml(system.name)}" tabindex="-1" aria-hidden="true" data-frame></iframe>
      <p class="arena-frame-message" data-message hidden></p>
    </div>
    <div class="arena-colors" data-colors hidden>
      <span>${escapeHtml(text.colorLabel)}</span>
      ${PALETTE.map((color, index) => `<button type="button" class="arena-swatch" data-color-key="${key}" data-color="${color || ""}" style="--swatch: ${color || system.swatches[0]}" aria-label="${escapeHtml(`${text.colorLabel}: ${text.colorNames[index]}`)}" title="${escapeHtml(canRecolor(system.swatches[0]) || !color ? text.colorNames[index] : text.colorRegenerate)}"></button>`).join("")}
      <label class="arena-swatch arena-swatch-custom" title="${escapeHtml(text.colorCustom)}" data-custom-swatch>
        <input type="color" value="${system.swatches[0]}" data-custom-color="${key}" aria-label="${escapeHtml(`${text.colorLabel}: ${text.colorCustom}`)}">
        <span aria-hidden="true">+</span>
      </label>
    </div>
    <footer class="arena-card-foot">
      <button class="arena-pick" type="button" data-pick="${key}"><span data-pick-label></span></button>
      <div class="arena-tools">${tool("expand", "data-expand")}${tool("copyCode", "data-copy")}${tool("download", "data-download")}${tool("retry", "data-retry")}</div>
    </footer>
  </article>`;
}

// Web rounds show one big preview at a time; this row of small live
// thumbnails switches between the versions (also with ← / →).
const shownSystem = (round) => (roundSystems(round).some((system) => system.id === round.view) ? round.view : roundSystems(round)[0]?.id);
function switcherMarkup(round, systems) {
  return `<div class="arena-switcher" role="tablist" aria-label="${escapeHtml(t().switchLabel)}">${systems.map((system) => `<button type="button" role="tab" class="arena-switch" data-switch="${round.id}:${system.id}">
      <span class="arena-thumb"><iframe sandbox="allow-same-origin" tabindex="-1" aria-hidden="true" title="" data-thumb></iframe></span>
      <span class="arena-switch-label"><span class="arena-card-dots" aria-hidden="true">${system.swatches.slice(0, 3).map((color) => `<i style="background:${color}"></i>`).join("")}</span><strong>${escapeHtml(system.name)}</strong><small data-switch-status></small></span>
    </button>`).join("")}</div>`;
}

function turnMarkup(round) {
  const systems = roundSystems(round);
  return `<section class="arena-turn" id="turn-${round.id}" data-turn="${round.id}">
    <div class="arena-user">
      <div class="arena-bubble">${round.image ? `<img src="${escapeHtml(round.image)}" alt="">` : ""}${round.text ? `<p>${escapeHtml(round.text)}</p>` : ""}</div>
    </div>
    <div class="arena-reply">
      <img class="arena-avatar" src="${MARK}" width="322" height="348" alt="">
      <div class="arena-reply-body">
        <p class="arena-reply-lead" data-lead></p>
        ${round.device === "web" && systems.length > 1 ? switcherMarkup(round, systems) : ""}
        <div class="arena-cards" data-device="${round.device === "web" ? "web" : "mobile"}" style="--arena-cols: ${systems.length}">${systems.map((system) => cardMarkup(round, system)).join("")}</div>
      </div>
    </div>
  </section>`;
}

// Web designs render at a real desktop width inside a narrow card: the frames
// get WEB_WIDTH and are scaled down to the card's width (re-fit on resize).
const frameObserver = new ResizeObserver((entries) => entries.forEach((entry) => fitWebFrame(entry.target)));
function fitWebFrame(frame) {
  const scale = frame.clientWidth / WEB_WIDTH;
  if (!scale) return;
  frame.querySelectorAll("iframe").forEach((iframe) => {
    iframe.style.width = `${WEB_WIDTH}px`;
    iframe.style.height = `${frame.clientHeight / scale}px`;
    iframe.style.transform = `scale(${scale})`;
  });
}

function renderThread() {
  const conversation = active();
  const rounds = conversation?.rounds || [];
  $("[data-app]").dataset.state = rounds.length ? "chat" : "empty";
  const thread = $("[data-thread]");
  const key = `${conversation?.id || ""}|${rounds.map((round) => round.id).join(",")}|${language}`;
  if (thread.dataset.key !== key) {
    thread.innerHTML = rounds.map(turnMarkup).join("");
    thread.dataset.key = key;
    frameObserver.disconnect();
    thread.querySelectorAll('.arena-frame[data-device="web"]').forEach((frame) => frameObserver.observe(frame));
    rounds.forEach((round) => roundSystems(round).forEach((system) => paintFrame(round, system.id, true)));
  }
  rounds.forEach((round) => {
    roundSystems(round).forEach((system) => renderCard(round, system.id));
    renderLead(round);
  });
}

function renderLead(round) {
  const node = $(`[data-turn="${round.id}"] [data-lead]`);
  if (!node) return;
  const names = roundSystems(round).map((system) => system.name).join(language === "en" ? ", " : "、");
  const working = Object.values(round.results).some((result) => result.status === "streaming" || result.status === "waiting");
  if (round.focused) node.textContent = working ? t().focusedWorking(names) : t().focusedLead(names);
  else node.textContent = working ? t().working(names) : t().answered(names);
}

function renderCard(round, systemId) {
  const card = $(`[data-card="${round.id}:${systemId}"]`);
  if (!card) return;
  const text = t();
  const result = round.results[systemId] || { status: "waiting", html: "" };
  renderSwitch(round, systemId, card, result);
  const status = $("[data-status]", card);
  status.textContent = result.status === "streaming" && result.html ? text.chars(result.html.length) : text.status[result.status];
  status.dataset.state = result.status;
  const message = $("[data-message]", card);
  message.hidden = result.status !== "error";
  message.textContent = result.status === "error" ? errorText(result) : "";
  const pick = active()?.pick;
  const picked = pick?.roundId === round.id && pick?.systemId === systemId;
  const ready = Boolean(result.html) && result.status !== "streaming";
  card.classList.toggle("is-picked", picked);
  const pickButton = $("[data-pick]", card);
  pickButton.disabled = !ready;
  // Focused rounds continue automatically; picking is only for comparisons.
  pickButton.hidden = Boolean(round.focused);
  pickButton.setAttribute("aria-pressed", String(picked));
  $("[data-pick-label]", card).textContent = picked ? text.picked : text.pick;
  ["expand", "copy", "download"].forEach((tool) => { $(`[data-${tool}]`, card).disabled = !result.html; });
  $("[data-colors]", card).hidden = !(result.status === "done" || result.status === "cut");
  card.querySelectorAll("[data-color]").forEach((swatch) => swatch.setAttribute("aria-pressed", String((swatch.dataset.color || null) === (result.color || null))));
  // A color picked with the + swatch (not one of the presets) shows on that swatch.
  const custom = Boolean(result.color) && !PALETTE.includes(result.color);
  const customSwatch = $("[data-custom-swatch]", card);
  customSwatch.classList.toggle("is-on", custom);
  customSwatch.style.setProperty("--swatch", custom ? result.color : "transparent");
  if (custom) $("[data-custom-color]", customSwatch).value = result.color;
  $("[data-retry]", card).hidden = !(result.status === "error" || result.status === "cut");
}

function renderSwitch(round, systemId, card, result) {
  const shown = shownSystem(round) === systemId;
  card.classList.toggle("is-shown", shown);
  const tab = $(`[data-switch="${round.id}:${systemId}"]`);
  if (!tab) return;
  tab.setAttribute("aria-selected", String(shown));
  tab.tabIndex = shown ? 0 : -1;
  $("[data-switch-status]", tab).textContent = t().status[result.status];
  $("[data-switch-status]", tab).dataset.state = result.status;
  // Thumbnails repaint only when a version finishes or changes color.
  const thumb = $("[data-thumb]", tab);
  const signature = `${result.status}:${result.html?.length || 0}:${result.color || ""}`;
  if (result.status !== "streaming" && thumb.dataset.painted !== signature) {
    thumb.dataset.painted = signature;
    thumb.onload = () => freezeFrame(thumb);
    thumb.srcdoc = cleanHtml(designHtml(result, systemId)) || "<!doctype html><html><body style=\"margin:0;background:#fafafa\"></body></html>";
  }
}

function showSystem(round, systemId, focus = false) {
  round.view = systemId;
  saveStore();
  roundSystems(round).forEach((system) => renderCard(round, system.id));
  if (focus) $(`[data-switch="${round.id}:${systemId}"]`)?.focus();
}

// Two stacked frames per card: the next version loads in the hidden one and is
// swapped in once loaded, with the scroll position (reported by the preview
// guard) restored, so a preview never flashes blank or jumps to the top while
// a design streams in.
function paintFrame(round, systemId, force = false) {
  const card = $(`[data-card="${round.id}:${systemId}"]`);
  const result = round.results[systemId];
  if (!card || !result) return;
  const html = cleanHtml(designHtml(result, systemId));
  const signature = `${html.length}:${result.color || ""}`;
  if (!force && card.dataset.painted === signature) return;
  card.dataset.painted = signature;
  const [first, second] = card.querySelectorAll("[data-frame]");
  const front = first.classList.contains("is-front") ? first : second;
  const back = front === first ? second : first;
  const scrollY = Number(front.dataset.scrollY || 0);
  back.onload = () => {
    back.dataset.scrollY = String(scrollY);
    if (scrollY) back.contentWindow?.postMessage({ arena: "restore", y: scrollY }, "*");
    back.classList.add("is-front");
    back.removeAttribute("aria-hidden");
    back.removeAttribute("tabindex");
    front.classList.remove("is-front");
    front.setAttribute("aria-hidden", "true");
    front.setAttribute("tabindex", "-1");
  };
  back.srcdoc = guarded(html) || "<!doctype html><html><body style=\"margin:0;background:#fafafa\"></body></html>";
}
function schedulePaint(round, systemId) {
  const key = `${round.id}:${systemId}`;
  if (paintTimers.has(key)) return;
  paintTimers.set(key, window.setTimeout(() => {
    paintTimers.delete(key);
    paintFrame(round, systemId);
  }, PAINT_MS));
}

function renderHistory() {
  const text = t();
  const history = $("[data-history]");
  $("[data-history-empty]").hidden = store.conversations.length > 0;
  history.innerHTML = store.conversations.map((conversation) => {
    const current = conversation.id === store.activeId;
    const rounds = current && conversation.rounds.length > 1
      ? `<ol class="arena-history-rounds">${conversation.rounds.map((round, index) => `<li><a href="#turn-${round.id}" data-jump="${round.id}">${escapeHtml(text.roundOf(index + 1, round.text || text.untitled))}</a></li>`).join("")}</ol>`
      : "";
    return `<div class="arena-history-item"><button type="button" data-conversation="${conversation.id}"${current ? ' aria-current="true"' : ""}>${escapeHtml(conversation.title || text.untitled)}</button>${rounds}</div>`;
  }).join("");
  $("[data-topbar-title]").textContent = active()?.title || text.arena;
}

// The latest finished version of the focused system, which the next message
// improves (focus starts when a compared version is picked and sent).
function focusBase(conversation) {
  const systemId = conversation?.focus;
  if (!systemId) return null;
  for (let index = conversation.rounds.length - 1; index >= 0; index -= 1) {
    const round = conversation.rounds[index];
    const result = round.results[systemId];
    if (result?.html && result.status !== "streaming" && result.status !== "waiting") return { round, systemId, result, index };
  }
  return null;
}

function pickedRound() {
  const conversation = active();
  const pick = conversation?.pick;
  const round = pick && conversation.rounds.find((item) => item.id === pick.roundId);
  return round?.results[pick.systemId]?.html ? { conversation, round, systemId: pick.systemId, index: conversation.rounds.indexOf(round) } : null;
}

function renderComposer() {
  const text = t();
  const picked = pickedRound();
  const focusId = active()?.focus || null;
  const target = picked?.systemId || focusId;
  const prompt = $("[data-prompt]");
  prompt.placeholder = target ? text.placeholderRefine(systemName(target)) : text.placeholder;
  $("[data-context]").hidden = !target;
  if (picked) $("[data-context-text]").textContent = text.context(systemName(picked.systemId), picked.index + 1);
  else if (focusId) $("[data-context-text]").textContent = text.focusContext(systemName(focusId));
  $("[data-unpick]").setAttribute("aria-label", picked ? (language === "en" ? "Clear pick" : "取消选择") : text.exitFocus);
  $("[data-unpick]").title = picked ? "" : text.exitFocus;
  // While focused, the next message always improves that one version, so the
  // system and Web / Phone choices (which only start comparisons) step aside.
  $("[data-systems-menu]").hidden = Boolean(focusId && !picked);
  $(".arena-device").hidden = Boolean(focusId && !picked);
  $("[data-attachment]").hidden = !pendingImage;
  if (pendingImage) $("[data-attachment-image]").src = pendingImage;
  const busy = isBusy();
  const submit = $("[data-submit]");
  submit.dataset.mode = busy ? "stop" : "send";
  submit.disabled = !busy && !prompt.value.trim() && !pendingImage;
  $("[data-submit-label]").textContent = busy ? text.stop : text.send;
  submit.title = busy ? text.stop : text.send;
}

function renderPicker() {
  const text = t();
  const full = selectedSystems.length >= MAX_SYSTEMS;
  const card = (system) => {
    const on = selectedSystems.includes(system.id);
    const blocked = !on && full;
    return `<button type="button" class="arena-system" data-system="${system.id}" aria-pressed="${on}"${blocked ? ` aria-disabled="true" title="${escapeHtml(text.systemsLimit)}"` : ""}>
      <span class="arena-system-swatches" aria-hidden="true">${system.swatches.map((color) => `<i style="background:${color}"></i>`).join("")}</span>
      <span class="arena-system-name"><strong>${escapeHtml(system.name)}</strong><small>${escapeHtml(system.org)}</small></span>
      <span class="arena-system-desc">${escapeHtml(system[language])}</span>
      <span class="arena-system-check" aria-hidden="true">${on ? "✓" : ""}</span>
    </button>`;
  };
  $("[data-systems]").innerHTML = GROUPS.map((group) => `<p class="arena-systems-group">${escapeHtml(text.groups[group])}</p>${SYSTEMS.filter((system) => system.group === group).map(card).join("")}`).join("");
  $("[data-systems-hint]").textContent = text.systemsHint(selectedSystems.length);
  const chosen = selectedSystems.map(systemById);
  $("[data-systems-dots]").innerHTML = chosen.map((system) => `<i style="background:${system.swatches[0]}"></i>`).join("");
  $("[data-systems-summary]").textContent = chosen.map((system) => system.name).join(" · ");
  $("[data-systems-toggle]").setAttribute("aria-label", `${text.systemsLabel}: ${chosen.map((system) => system.name).join(", ")}`);
}

function renderSkills() {
  const text = t();
  const full = selectedSkills.length >= MAX_SKILLS;
  $("[data-skills]").innerHTML = SKILLS.map((skill) => {
    const on = selectedSkills.includes(skill.id);
    const [name, desc] = skill[language];
    return `<button type="button" class="arena-system" data-skill="${skill.id}" aria-pressed="${on}"${!on && full ? ` aria-disabled="true" title="${escapeHtml(text.skillsLimit)}"` : ""}>
      <span class="arena-skill-name"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${skill.icon}"/></svg><strong>${escapeHtml(name)}</strong></span>
      <span class="arena-system-desc">${escapeHtml(desc)}</span>
      <span class="arena-system-check" aria-hidden="true">${on ? "✓" : ""}</span>
    </button>`;
  }).join("");
  $("[data-skills-hint]").textContent = text.skillsHint(selectedSkills.length);
  $("[data-skills-count]").textContent = selectedSkills.length || "";
  const names = selectedSkills.map((id) => SKILLS.find((skill) => skill.id === id)[language][0]);
  $("[data-skills-toggle]").setAttribute("aria-label", `${text.skillsLabel}: ${names.join(", ") || "—"}`);
}

function toggleSkill(id) {
  if (selectedSkills.includes(id)) selectedSkills = selectedSkills.filter((item) => item !== id);
  else if (selectedSkills.length >= MAX_SKILLS) { $("[data-skills-hint]").textContent = t().skillsLimit; return; }
  else selectedSkills = SKILLS.map((skill) => skill.id).filter((item) => item === id || selectedSkills.includes(item));
  try { sessionStorage.setItem(SKILLS_KEY, JSON.stringify(selectedSkills)); } catch {}
  renderSkills();
}

function setSkillsOpen(open) {
  $("[data-skills-pop]").hidden = !open;
  $("[data-skills-toggle]").setAttribute("aria-expanded", String(open));
  if (open) setSystemsOpen(false);
}

function renderAll() {
  renderHistory();
  renderThread();
  renderComposer();
}

function renderStatic(nextLanguage) {
  language = nextLanguage === "en" ? "en" : "zh";
  const text = t();
  document.documentElement.lang = language === "en" ? "en" : "zh-CN";
  document.title = text.pageTitle;
  $('meta[name="description"]')?.setAttribute("content", text.description);
  document.querySelectorAll("[data-text]").forEach((node) => {
    const value = text[node.dataset.text];
    if (typeof value === "string") node.textContent = value;
  });
  document.querySelectorAll("[data-zh-label][data-en-label]").forEach((node) => node.setAttribute("aria-label", language === "en" ? node.dataset.enLabel : node.dataset.zhLabel));
  $("[data-examples]").innerHTML = text.examples.map((example, index) => `<button type="button" class="arena-suggestion" data-example="${index}"><strong>${escapeHtml(example.title)}</strong><span>${escapeHtml(example.text)}</span></button>`).join("");
  renderPicker();
  renderSkills();
  setDevice(device);
  renderAll();
}

function toggleSystem(id) {
  if (selectedSystems.includes(id)) {
    if (selectedSystems.length === 1) return;
    selectedSystems = selectedSystems.filter((item) => item !== id);
  } else {
    if (selectedSystems.length >= MAX_SYSTEMS) {
      $("[data-systems-hint]").textContent = t().systemsLimit;
      return;
    }
    // Keep the catalog order so cards always appear in the same sequence.
    selectedSystems = SYSTEMS.map((system) => system.id).filter((item) => item === id || selectedSystems.includes(item));
  }
  saveSelectedSystems();
  renderPicker();
}

function setSystemsOpen(open) {
  if (open) setSkillsOpen(false);
  $("[data-systems-pop]").hidden = !open;
  $("[data-systems-toggle]").setAttribute("aria-expanded", String(open));
}
function setSidebarOpen(open) {
  $("[data-app]").classList.toggle("is-sidebar-open", open);
  const toggle = $("[data-sidebar-toggle]");
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? t().closeHistory : t().openHistory);
}

let toastTimer = 0;
function toast(message) {
  const node = $("[data-toast]");
  node.textContent = message;
  node.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { node.hidden = true; }, 4000);
}

function autoresize() {
  const prompt = $("[data-prompt]");
  prompt.style.height = "auto";
  prompt.style.height = `${Math.min(prompt.scrollHeight, 220)}px`;
}

// ---- Screenshots -----------------------------------------------------------
async function loadImage(file) {
  try {
    pendingImage = await screenshotToDataUrl(file);
  } catch (error) {
    return toast(error.message === "too_large" ? t().imageTooBig : t().imageUnreadable);
  }
  renderComposer();
  $("[data-prompt]").focus();
  return undefined;
}

// ---- Generation ------------------------------------------------------------
// `change` regenerates one card from its current design with one more change
// request (used to bake a main color into black-and-white systems).
async function generate(conversation, round, systemId, change = null) {
  const key = `${round.id}:${systemId}`;
  const previous = round.results[systemId];
  const result = { status: "streaming", html: "", error: null, color: change ? change.color : null, colorBaked: Boolean(change) };
  round.results[systemId] = result;
  controllers.get(key)?.abort();
  const controller = new AbortController();
  controllers.set(key, controller);
  const visible = () => conversation.id === store.activeId;
  if (visible()) { renderCard(round, systemId); renderLead(round); }
  renderComposer();
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        system: systemId,
        prompt: round.prompt,
        feedback: change ? [...round.feedback, change.text].slice(-8) : round.feedback,
        base: change ? previous.html : round.base || undefined,
        baseSystem: change ? systemId : round.baseSystem || undefined,
        image: round.image || undefined,
        device: round.device || "mobile",
        skills: round.skills || [],
        language,
      }),
    });
    if (!response.ok || !response.body) {
      const data = await response.json().catch(() => ({}));
      result.status = "error";
      result.error = data.error || (response.status === 413 ? "image_too_large" : "no_api");
      result.httpStatus = response.status;
    } else {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        result.html += decoder.decode(value, { stream: true });
        if (visible()) { renderCard(round, systemId); schedulePaint(round, systemId); }
      }
      const trailer = result.html.match(/<!--arena:([a-z]+)-->\s*$/);
      result.html = cleanHtml(result.html);
      result.status = !result.html ? "error" : trailer?.[1] === "done" ? "done" : "cut";
    }
  } catch (error) {
    result.status = result.html ? "cut" : "error";
    result.error = error.name === "AbortError" ? "default" : "network";
    result.html = cleanHtml(result.html);
  }
  controllers.delete(key);
  saveStore();
  if (visible()) { paintFrame(round, systemId, true); renderCard(round, systemId); renderLead(round); }
  renderComposer();
  window.image2Analytics?.track?.("arena_design", { system: systemId, status: result.status, image: Boolean(round.image) });
}

// A picked color travels with the next change request, so every system uses it.
function withColor(message, result) {
  return result?.color ? `${message} ${t().colorChange(result.color)}` : message;
}

// A request that names the kind of screen switches Web / Phone to match,
// so "做一个作品集网站" is never generated as a phone layout by mistake.
const WEB_WORDS = /网页|网站|官网|落地页|首页.*网|后台|管理系统|仪表盘|控制台|桌面端|电脑端|pc端|\bweb\b|website|web ?page|landing|dashboard|desktop|admin/i;
const MOBILE_WORDS = /手机|移动端|小程序|\bapp\b|ios|android|安卓|mobile|phone/i;
function deviceFromText(message) {
  const web = WEB_WORDS.test(message);
  const mobile = MOBILE_WORDS.test(message);
  return web === mobile ? null : web ? "web" : "mobile";
}

function send() {
  const text = t();
  const prompt = $("[data-prompt]");
  const message = prompt.value.trim();
  if ((!message && !pendingImage) || isBusy()) return;
  const named = deviceFromText(message);
  const focusing = Boolean(pickedRound() || active()?.focus);
  if (!focusing && named && named !== device) {
    setDevice(named);
    toast(named === "web" ? text.switchedWeb : text.switchedMobile);
  }
  let conversation = active();
  if (!conversation) {
    conversation = { id: uid(), title: (message || text.untitled).slice(0, 48), pick: null, rounds: [] };
    store.conversations.unshift(conversation);
    store.conversations = store.conversations.slice(0, MAX_CONVERSATIONS);
    store.activeId = conversation.id;
  }
  // A picked version starts (or moves) the focus; while focused, every message
  // improves the latest version of that one system. Otherwise: a comparison.
  const picked = pickedRound();
  const source = picked ? { round: picked.round, systemId: picked.systemId, result: picked.round.results[picked.systemId] } : focusBase(conversation);
  let request;
  let systems;
  let roundDevice = device;
  if (source) {
    // The base design already holds earlier changes; keep the last few for context.
    request = { prompt: source.round.prompt, feedback: [...source.round.feedback, withColor(message || text.imageOnly, source.result)].slice(-4), base: designHtml(source.result, source.systemId), baseSystem: source.systemId };
    systems = [source.systemId];
    roundDevice = source.round.device || device;
    conversation.focus = source.systemId;
  } else {
    request = { prompt: message || text.imageOnly, feedback: [], base: null, baseSystem: null };
    systems = [...selectedSystems];
  }
  const round = {
    id: uid(),
    text: message,
    image: pendingImage,
    ...request,
    systems,
    device: roundDevice,
    skills: [...selectedSkills],
    focused: Boolean(source),
    results: Object.fromEntries(systems.map((id) => [id, { status: "waiting", html: "" }])),
  };
  conversation.rounds.push(round);
  conversation.pick = null;
  prompt.value = "";
  pendingImage = null;
  autoresize();
  setSystemsOpen(false);
  setSkillsOpen(false);
  saveStore();
  renderAll();
  $(`[data-turn="${round.id}"]`)?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  round.systems.forEach((systemId) => generate(conversation, round, systemId));
}

function startNew() {
  store.activeId = null;
  pendingImage = null;
  $("[data-prompt]").value = "";
  autoresize();
  setSidebarOpen(false);
  renderAll();
  window.scrollTo({ top: 0 });
  $("[data-prompt]").focus();
}

// ---- Events ----------------------------------------------------------------
$("[data-composer]").addEventListener("submit", (event) => {
  event.preventDefault();
  if (isBusy()) {
    controllers.forEach((controller) => controller.abort());
    return;
  }
  send();
});

const prompt = $("[data-prompt]");
prompt.addEventListener("input", () => { autoresize(); renderComposer(); });
prompt.addEventListener("keydown", (event) => {
  // Enter sends, Shift+Enter adds a line; never send while an IME is composing.
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    $("[data-composer]").requestSubmit();
  }
});
prompt.addEventListener("paste", (event) => {
  const file = imageFromPaste(event);
  if (file) {
    event.preventDefault();
    loadImage(file);
  }
});
$("[data-file]").addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) loadImage(file);
  event.target.value = "";
});
const composer = $("[data-composer]");
composer.addEventListener("dragover", (event) => {
  if (![...(event.dataTransfer?.types || [])].includes("Files")) return;
  event.preventDefault();
  composer.classList.add("is-dragging");
});
composer.addEventListener("dragleave", (event) => {
  if (!composer.contains(event.relatedTarget)) composer.classList.remove("is-dragging");
});
composer.addEventListener("drop", (event) => {
  event.preventDefault();
  composer.classList.remove("is-dragging");
  const file = imageFromDrop(event);
  if (file) loadImage(file);
});

document.addEventListener("keydown", (event) => {
  const tab = event.target.closest?.("[data-switch]");
  if (tab && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
    const [roundId, systemId] = tab.dataset.switch.split(":");
    const round = active()?.rounds.find((item) => item.id === roundId);
    if (!round) return;
    const ids = roundSystems(round).map((system) => system.id);
    const next = ids[(ids.indexOf(systemId) + (event.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length];
    event.preventDefault();
    showSystem(round, next, true);
    return;
  }
  if (event.key !== "Escape") return;
  if (!$("[data-systems-pop]").hidden) { setSystemsOpen(false); $("[data-systems-toggle]").focus(); }
  if (!$("[data-skills-pop]").hidden) { setSkillsOpen(false); $("[data-skills-toggle]").focus(); }
  if ($("[data-app]").classList.contains("is-sidebar-open")) setSidebarOpen(false);
});

document.addEventListener("click", async (event) => {
  if (!event.target.closest("[data-systems-menu]")) setSystemsOpen(false);
  if (!event.target.closest("[data-skills-menu]")) setSkillsOpen(false);
  const target = event.target.closest("button, a[data-jump]");
  if (!target) return;
  const data = target.dataset;
  if (data.system) return toggleSystem(data.system);
  if (data.skill) return toggleSkill(data.skill);
  if (target.matches("[data-skills-toggle]")) return setSkillsOpen($("[data-skills-pop]").hidden);
  if (data.device) return setDevice(data.device);
  if (target.matches("[data-systems-toggle]")) return setSystemsOpen($("[data-systems-pop]").hidden);
  if (target.matches("[data-sidebar-toggle]")) return setSidebarOpen(!$("[data-app]").classList.contains("is-sidebar-open"));
  if (target.matches("[data-scrim]")) return setSidebarOpen(false);
  if (target.matches("[data-new]")) return startNew();
  if (target.matches("[data-attach]")) return $("[data-file]").click();
  if (target.matches("[data-remove-image]")) { pendingImage = null; renderComposer(); return prompt.focus(); }
  if (data.example !== undefined) {
    prompt.value = t().examples[Number(data.example)].text;
    autoresize();
    renderComposer();
    return prompt.focus();
  }
  if (data.conversation) {
    store.activeId = data.conversation;
    pendingImage = null;
    setSidebarOpen(false);
    renderAll();
    return window.scrollTo({ top: document.documentElement.scrollHeight });
  }
  if (data.jump) {
    event.preventDefault();
    setSidebarOpen(false);
    return $(`[data-turn="${data.jump}"]`)?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  }
  if (target.matches("[data-unpick]")) {
    const conversation = active();
    if (conversation?.pick) conversation.pick = null;
    else if (conversation) conversation.focus = null;
    saveStore();
    renderAll();
    return prompt.focus();
  }
  if (data.size) return setDialogSize(Number(data.size));
  if (target.matches("[data-close]")) return $("[data-dialog]").close();

  const key = data.pick || data.retry || data.copy || data.download || data.expand || data.colorKey || data.switch;
  if (!key) return undefined;
  const [roundId, systemId] = key.split(":");
  const conversation = active();
  const round = conversation?.rounds.find((item) => item.id === roundId);
  if (!round) return undefined;
  const html = designHtml(round.results[systemId], systemId);
  if (data.colorKey) return setColor(conversation, round, systemId, data.color || null);
  if (data.switch) return showSystem(round, systemId);
  if (data.pick) {
    const same = conversation.pick?.roundId === roundId && conversation.pick?.systemId === systemId;
    conversation.pick = same ? null : { roundId, systemId };
    saveStore();
    renderAll();
    return prompt.focus();
  }
  if (data.retry) return isBusy() ? undefined : generate(conversation, round, systemId);
  if (data.copy && html) {
    try { await navigator.clipboard.writeText(html); } catch {
      const field = Object.assign(document.createElement("textarea"), { value: html });
      field.style.cssText = "position:fixed;opacity:0";
      document.body.append(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    return toast(t().copied);
  }
  if (data.download && html) {
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const index = conversation.rounds.indexOf(round) + 1;
    const link = Object.assign(document.createElement("a"), { href: url, download: `ondesign-${systemId}-round-${index}.html` });
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return undefined;
  }
  if (data.expand && html) return openDialog(`${systemName(systemId)} · ${t().round(conversation.rounds.indexOf(round) + 1)}`, systemName(systemId), html, round.device);
  return undefined;
});

// `save: false` while the custom color picker is being dragged (saved on change).
function setColor(conversation, round, systemId, color, { save = true } = {}) {
  const result = round.results[systemId];
  if (!result?.html) return;
  if (canRecolor(systemById(systemId)?.swatches[0] || "")) {
    result.color = color;
    result.colorBaked = false;
    if (save) saveStore();
    paintFrame(round, systemId);
    renderCard(round, systemId);
    return;
  }
  // No main color to shift (black-and-white systems): regenerate this card.
  if (!save || isBusy() || !color || color === result.color) return;
  generate(conversation, round, systemId, { color, text: t().colorChange(color) });
}

// The + swatch: recolor live while dragging (colored systems), commit on change.
function onCustomColor(event, save) {
  const input = event.target.closest?.("[data-custom-color]");
  if (!input) return;
  const [roundId, systemId] = input.dataset.customColor.split(":");
  const conversation = active();
  const round = conversation?.rounds.find((item) => item.id === roundId);
  if (round) setColor(conversation, round, systemId, input.value.toUpperCase(), { save });
}
document.addEventListener("input", (event) => onCustomColor(event, false));
document.addEventListener("change", (event) => onCustomColor(event, true));

function openDialog(title, frameTitle, html, roundDevice) {
  $("[data-dialog-title]").textContent = title;
  $("[data-dialog-frame]").srcdoc = guarded(cleanHtml(html));
  $("[data-dialog-frame]").title = frameTitle;
  setDialogSize(roundDevice === "web" ? 1280 : roundDevice === "mobile" ? 390 : window.innerWidth < 800 ? 390 : 1280);
  $("[data-dialog]").showModal();
}
function setDialogSize(width) {
  $("[data-dialog-frame]").style.width = `${width}px`;
  document.querySelectorAll("[data-size]").forEach((button) => button.setAttribute("aria-pressed", String(Number(button.dataset.size) === width)));
}

if (window.image2I18n?.registerPage) window.image2I18n.registerPage(renderStatic);
else renderStatic(new URLSearchParams(location.search).get("lang"));
