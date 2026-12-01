// Design arena page (arena.html).
// Owns the arena UI: one prompt → three designs streamed in parallel from
// /api/design-arena (Material 3, Ant Design, shadcn/ui). The visitor picks one,
// describes changes, and the next round regenerates all three from the pick.
// Designs render in sandboxed iframes without scripts.

const ENDPOINT = "./api/design-arena";
const STORAGE_KEY = "ondesign-arena-session";
const MAX_ROUNDS = 9;
const PAINT_MS = 700;
const SYSTEMS_KEY = "ondesign-arena-systems";
const MAX_SYSTEMS = 3;
// The ids match DESIGN_SYSTEMS in api/design-arena.js.
const SYSTEMS = [
  { id: "material3", name: "Material 3", org: "Google", swatches: ["#6750A4", "#EADDFF", "#625B71", "#FEF7FF"], zh: "柔和的色调层级、胶囊按钮和圆润卡片", en: "Tonal color layers, pill buttons, rounded cards" },
  { id: "antd", name: "Ant Design", org: "Ant Group", swatches: ["#1677FF", "#52C41A", "#FAAD14", "#F5F5F5"], zh: "企业级后台：紧凑、信息密度高、蓝色主色", en: "Enterprise apps: compact, dense, blue primary" },
  { id: "shadcn", name: "shadcn/ui", org: "shadcn", swatches: ["#09090B", "#71717A", "#E4E4E7", "#FFFFFF"], zh: "黑白极简：细边框卡片、克制的颜色", en: "Monochrome minimal: hairline cards, restrained color" },
  { id: "apple", name: "Apple HIG", org: "Apple", swatches: ["#007AFF", "#34C759", "#FF9500", "#F2F2F7"], zh: "iOS 原生风格：大标题、分组列表、系统蓝", en: "Native iOS: large titles, grouped lists, system blue" },
  { id: "fluent", name: "Fluent 2", org: "Microsoft", swatches: ["#0F6CBD", "#EBF3FC", "#242424", "#FAFAFA"], zh: "Segoe 字体、柔和层次、品牌蓝", en: "Segoe type, soft depth, brand blue" },
  { id: "carbon", name: "Carbon", org: "IBM", swatches: ["#0F62FE", "#161616", "#F4F4F4", "#DA1E28"], zh: "直角、IBM Plex 字体、严谨网格", en: "Square corners, IBM Plex, a strict grid" },
  { id: "chakra", name: "Chakra UI", org: "Chakra", swatches: ["#3182CE", "#319795", "#805AD5", "#1A202C"], zh: "友好的圆角、清晰的间距与阴影", en: "Friendly radii, clear spacing and shadows" },
  { id: "elementplus", name: "Element Plus", org: "Element", swatches: ["#409EFF", "#67C23A", "#E6A23C", "#F56C6C"], zh: "中后台常用：表单、表格、蓝色主色", en: "Admin staple: forms, tables, blue primary" },
];
const DEFAULT_SYSTEMS = ["material3", "antd", "shadcn"];
const systemById = (id) => SYSTEMS.find((system) => system.id === id);
const systemName = (id) => systemById(id)?.name || id;
const roundSystems = (round) => (round.systems?.length ? round.systems : DEFAULT_SYSTEMS).map(systemById).filter(Boolean);

const copy = {
  zh: {
    pageTitle: "设计竞技场 · ONDesign",
    description: "ONDesign 设计竞技场：选择 Material 3、Ant Design、shadcn/ui、Apple、Fluent、Carbon 等设计系统，一句话描述界面，并排对比，选一个继续优化。",
    title: "一句话描述界面，多套设计系统同时出图",
    lead: "先选 1 到 3 个设计系统，再描述界面，同一个需求会分别按每个系统的风格生成。挑一个最接近的，说说要改什么，所有版本会基于它一起更新。",
    systemsLabel: "选择要对比的设计系统",
    systemsHint: (n) => `已选 ${n} / ${MAX_SYSTEMS}，最多同时对比 ${MAX_SYSTEMS} 个`,
    systemsLimit: `最多选 ${MAX_SYSTEMS} 个，先取消一个再选`,
    promptLabel: "你想设计什么界面？",
    placeholder: "例如：独立咖啡店的会员积分首页，显示积分、下一杯奖励进度和优惠券。",
    examples: ["咖啡店会员积分首页", "团队项目管理看板", "个人作品集首页", "健身打卡 App 今日页"],
    generate: (n) => `生成 ${n} 版`,
    generating: "生成中…",
    note: "你输入的内容会发送给 DeepSeek 的模型生成设计。",
    noteLink: "隐私说明",
    round: (n) => `第 ${n} 轮`,
    roundBrief: (round) => round.feedback.length ? `基于你选的 ${systemName(round.baseSystem)} · ${round.feedback.at(-1)}` : round.prompt,
    status: { waiting: "等待开始", streaming: "正在生成", done: "完成", cut: "生成被截断", error: "生成失败" },
    chars: (n) => `已生成 ${n.toLocaleString()} 字符`,
    pick: "选这个",
    picked: "已选中",
    expand: "放大预览",
    copyCode: "复制代码",
    copied: "已复制",
    download: "下载 HTML",
    retry: "重试",
    refineLabel: (name) => `你选了 ${name}。还想改什么？`,
    refinePlaceholder: "例如：更温暖一点，把优惠券放到第一屏，按钮再大一些。",
    pickFirst: "先在上面选一个最接近的版本。",
    regenerate: "基于它重新生成",
    startOver: "换个新需求",
    close: "关闭",
    maxRounds: "已经到最后一轮了。可以下载喜欢的版本，或者换个新需求。",
    errors: {
      not_configured: "设计竞技场还没有在这个网站上启用（服务器缺少 DeepSeek API key）。",
      invalid_key: "DeepSeek 拒绝了服务器上的 API key。请检查 key 是否正确、是否已被删除。",
      rate_limited: "生成得太频繁了，请等几分钟再试。",
      busy: "现在使用的人有点多，请稍后重试。",
      out_of_credit: "模型账户余额不足，暂时无法生成。",
      prompt_too_long: "描述太长了，请控制在 1500 字以内。",
      too_many_rounds: "这一轮已经太多次修改了，请换个新需求。",
      network: "连不上服务器，请检查网络后重试。",
      default: "这一版没有生成成功，请重试。",
    },
  },
  en: {
    pageTitle: "Design arena · ONDesign",
    description: "ONDesign design arena: choose design systems such as Material 3, Ant Design, shadcn/ui, Apple, Fluent and Carbon, describe a screen, compare side by side, then pick one and keep refining.",
    title: "Describe a screen. See it in several design systems.",
    lead: "Choose one to three design systems, then describe a screen and get it in each one's style. Pick the closest, say what to change, and every version updates from your pick.",
    systemsLabel: "Choose the design systems to compare",
    systemsHint: (n) => `${n} of ${MAX_SYSTEMS} selected. Compare up to ${MAX_SYSTEMS} at once`,
    systemsLimit: `You can pick up to ${MAX_SYSTEMS}. Deselect one first`,
    promptLabel: "What screen do you want to design?",
    placeholder: "For example: the home screen of a coffee shop loyalty app, with points, progress to the next free drink and coupons.",
    examples: ["Coffee shop loyalty home", "Team project dashboard", "Personal portfolio home", "Fitness app today screen"],
    generate: (n) => `Generate ${n}`,
    generating: "Generating…",
    note: "What you type is sent to DeepSeek's model to generate the designs.",
    noteLink: "Privacy",
    round: (n) => `Round ${n}`,
    roundBrief: (round) => round.feedback.length ? `From your ${systemName(round.baseSystem)} pick · ${round.feedback.at(-1)}` : round.prompt,
    status: { waiting: "Waiting", streaming: "Generating", done: "Done", cut: "Cut off", error: "Failed" },
    chars: (n) => `${n.toLocaleString()} characters so far`,
    pick: "Pick this",
    picked: "Picked",
    expand: "Enlarge",
    copyCode: "Copy code",
    copied: "Copied",
    download: "Download HTML",
    retry: "Try again",
    refineLabel: (name) => `You picked ${name}. What should change?`,
    refinePlaceholder: "For example: warmer, coupons on the first screen, bigger buttons.",
    pickFirst: "First pick the closest version above.",
    regenerate: "Regenerate from it",
    startOver: "New request",
    close: "Close",
    maxRounds: "That was the last round. Download the version you like, or start a new request.",
    errors: {
      not_configured: "The design arena is not switched on for this site yet (the server has no DeepSeek API key).",
      invalid_key: "DeepSeek rejected the server's API key. Check that the key is correct and hasn't been deleted.",
      rate_limited: "Too many generations in a short time. Wait a few minutes and try again.",
      busy: "A lot of people are generating right now. Try again shortly.",
      out_of_credit: "The model account is out of credit, so generation is paused.",
      prompt_too_long: "That description is too long. Keep it under 1,500 characters.",
      too_many_rounds: "This request has had a lot of changes. Start a new request.",
      network: "Can't reach the server. Check your connection and try again.",
      default: "This version didn't generate. Try again.",
    },
  },
};

const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
let language = "zh";
const t = () => copy[language];

// rounds[i] = { prompt, feedback: [], base: html|null, baseSystem, picked: systemId|null,
//               results: { [systemId]: { status, html, error } } }
let selectedSystems = readSelectedSystems();
let rounds = readSession();
let view = Math.max(0, rounds.length - 1);
const controllers = new Map();
const paintTimers = new Map();

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(saved)) return [];
    // A reload interrupts any stream; mark unfinished columns so they can be retried.
    saved.forEach((round) => Object.values(round.results || {}).forEach((result) => {
      if (result.status === "streaming" || result.status === "waiting") result.status = result.html ? "cut" : "error";
    }));
    saved.forEach((round, index) => { round.id ??= `restored-${index}`; });
    return saved;
  } catch {
    return [];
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
function saveSelectedSystems() {
  try { sessionStorage.setItem(SYSTEMS_KEY, JSON.stringify(selectedSystems)); } catch {}
}

function saveSession() {
  try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(rounds)); } catch {}
}

// Same cleanup as the server: keep the document, drop fences and scripts.
function cleanHtml(text) {
  const marker = text.lastIndexOf("<!--arena:");
  let html = marker >= 0 ? text.slice(0, marker) : text;
  const start = html.search(/<!doctype html|<html/i);
  if (start >= 0) html = html.slice(start);
  const end = html.toLowerCase().lastIndexOf("</html>");
  if (end >= 0) html = html.slice(0, end + 7);
  return html.replace(/<script\b[\s\S]*?(<\/script\s*>|$)/gi, "").replace(/```/g, "");
}

// ---- Rendering -------------------------------------------------------------
function columnMarkup(system) {
  return `<article class="arena-column" data-column="${system.id}">
    <header class="arena-column-head">
      <div><strong>${escapeHtml(system.name)}</strong><small>${escapeHtml(system.org)}</small></div>
      <span class="arena-status" data-status></span>
    </header>
    <div class="arena-frame"><iframe sandbox="" loading="lazy" title="${escapeHtml(system.name)}" data-frame></iframe><p class="arena-frame-message" data-message hidden></p></div>
    <footer class="arena-column-foot">
      <button class="arena-pick" type="button" data-pick="${system.id}"><span data-pick-label></span></button>
      <div class="arena-tools">
        <button type="button" data-expand="${system.id}"><span data-tool="expand"></span></button>
        <button type="button" data-copy="${system.id}"><span data-tool="copyCode"></span></button>
        <button type="button" data-download="${system.id}"><span data-tool="download"></span></button>
        <button type="button" data-retry="${system.id}" hidden><span data-tool="retry"></span></button>
      </div>
    </footer>
  </article>`;
}

function renderStage() {
  const stage = $("[data-stage]");
  stage.hidden = rounds.length === 0;
  if (!rounds.length) return;
  const text = t();
  const round = rounds[view];
  $("[data-round-title]").textContent = text.round(view + 1);
  $("[data-round-brief]").textContent = text.roundBrief(round);
  $("[data-rounds]").innerHTML = rounds.length > 1
    ? rounds.map((item, index) => `<button type="button" data-view="${index}" aria-pressed="${index === view}">${escapeHtml(text.round(index + 1))}${item.picked ? ` · ${escapeHtml(systemName(item.picked))}` : ""}</button>`).join("")
    : "";
  const grid = $("[data-grid]");
  const systems = roundSystems(round);
  if (grid.dataset.round !== String(round.id)) {
    grid.innerHTML = systems.map(columnMarkup).join("");
    grid.dataset.round = String(round.id);
    grid.style.setProperty("--arena-cols", String(systems.length));
    systems.forEach((system) => paintFrame(system.id, true));
  }
  systems.forEach((system) => renderColumn(system.id));
  renderRefine();
}

function renderColumn(systemId) {
  const column = $(`[data-column="${systemId}"]`);
  if (!column) return;
  const text = t();
  const round = rounds[view];
  const result = round.results[systemId] || { status: "waiting", html: "" };
  const status = $("[data-status]", column);
  status.textContent = result.status === "streaming" && result.html ? text.chars(result.html.length) : text.status[result.status];
  status.dataset.state = result.status;
  const message = $("[data-message]", column);
  message.hidden = result.status !== "error";
  message.textContent = result.status === "error" ? (text.errors[result.error] || text.errors.default) : "";
  const ready = Boolean(result.html) && result.status !== "streaming";
  const isLatest = view === rounds.length - 1;
  column.classList.toggle("is-picked", round.picked === systemId);
  const pick = $("[data-pick]", column);
  pick.disabled = !ready || !isLatest;
  pick.setAttribute("aria-pressed", String(round.picked === systemId));
  $("[data-pick-label]", column).textContent = round.picked === systemId ? text.picked : text.pick;
  column.querySelectorAll("[data-tool]").forEach((node) => { node.textContent = text[node.dataset.tool]; });
  ["expand", "copy", "download"].forEach((tool) => { $(`[data-${tool}]`, column).disabled = !result.html; });
  $("[data-retry]", column).hidden = !(isLatest && (result.status === "error" || result.status === "cut") && !["not_configured", "invalid_key"].includes(result.error));
}

function paintFrame(systemId, force = false) {
  const column = $(`[data-column="${systemId}"]`);
  const result = rounds[view]?.results[systemId];
  if (!column || !result) return;
  const frame = $("[data-frame]", column);
  const html = cleanHtml(result.html || "");
  if (force || frame.dataset.length !== String(html.length)) {
    frame.srcdoc = html || "<!doctype html><html><body style=\"margin:0;background:#fafafa\"></body></html>";
    frame.dataset.length = String(html.length);
  }
}

function schedulePaint(systemId) {
  if (paintTimers.has(systemId)) return;
  paintTimers.set(systemId, window.setTimeout(() => {
    paintTimers.delete(systemId);
    paintFrame(systemId);
  }, PAINT_MS));
}

function renderRefine() {
  const text = t();
  const round = rounds.at(-1);
  const refine = $("[data-refine]");
  const busy = isBusy();
  refine.hidden = !round || view !== rounds.length - 1;
  $("[data-refine-label]").textContent = round?.picked ? text.refineLabel(systemName(round.picked)) : text.pickFirst;
  const atLimit = rounds.length >= MAX_ROUNDS;
  $("[data-feedback]").placeholder = atLimit ? text.maxRounds : text.refinePlaceholder;
  $("[data-feedback]").disabled = !round?.picked || busy || atLimit;
  $("[data-refine-submit]").disabled = !round?.picked || busy || atLimit;
  $("[data-submit]").disabled = busy;
  $("[data-submit] span").textContent = busy ? text.generating : text.generate(selectedSystems.length);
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
  $("[data-prompt]").placeholder = text.placeholder;
  renderPicker();
  $("[data-examples]").innerHTML = text.examples.map((example) => `<button type="button" class="arena-chip" data-example="${escapeHtml(example)}">${escapeHtml(example)}</button>`).join("");
  renderStage();
  renderRefine();
}

function renderPicker() {
  const text = t();
  const full = selectedSystems.length >= MAX_SYSTEMS;
  $("[data-systems]").innerHTML = SYSTEMS.map((system) => {
    const on = selectedSystems.includes(system.id);
    const blocked = !on && full;
    return `<button type="button" class="arena-system" data-system="${system.id}" aria-pressed="${on}"${blocked ? ` aria-disabled="true" title="${escapeHtml(text.systemsLimit)}"` : ""}>
      <span class="arena-system-swatches" aria-hidden="true">${system.swatches.map((color) => `<i style="background:${color}"></i>`).join("")}</span>
      <span class="arena-system-name"><strong>${escapeHtml(system.name)}</strong><small>${escapeHtml(system.org)}</small></span>
      <span class="arena-system-desc">${escapeHtml(system[language])}</span>
      <span class="arena-system-check" aria-hidden="true">${on ? "✓" : ""}</span>
    </button>`;
  }).join("");
  $("[data-systems-hint]").textContent = text.systemsHint(selectedSystems.length);
  renderRefine();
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
    // Keep the catalog order so columns always appear in the same sequence.
    selectedSystems = SYSTEMS.map((system) => system.id).filter((item) => item === id || selectedSystems.includes(item));
  }
  saveSelectedSystems();
  renderPicker();
}

// ---- Generation ------------------------------------------------------------
const isBusy = () => controllers.size > 0;

async function generate(roundIndex, systemId) {
  const round = rounds[roundIndex];
  const result = { status: "streaming", html: "", error: null };
  round.results[systemId] = result;
  controllers.get(systemId)?.abort();
  const controller = new AbortController();
  controllers.set(systemId, controller);
  if (roundIndex === view) { renderColumn(systemId); renderRefine(); }
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        system: systemId,
        prompt: round.prompt,
        feedback: round.feedback,
        base: round.base || undefined,
        baseSystem: round.baseSystem || undefined,
        language,
      }),
    });
    if (!response.ok || !response.body) {
      const data = await response.json().catch(() => ({}));
      result.status = "error";
      result.error = data.error || (response.status === 404 ? "not_configured" : "default");
    } else {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        result.html += decoder.decode(value, { stream: true });
        if (roundIndex === view) { renderColumn(systemId); schedulePaint(systemId); }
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
  controllers.delete(systemId);
  saveSession();
  if (roundIndex === view) { paintFrame(systemId, true); renderColumn(systemId); }
  renderRefine();
  window.image2Analytics?.track?.("arena_design", { system: systemId, status: result.status });
}

function startRound(round) {
  const systems = round.systems.map(systemById);
  rounds.push({ ...round, id: `${Date.now()}-${rounds.length}`, picked: null, results: Object.fromEntries(systems.map((system) => [system.id, { status: "waiting", html: "" }])) });
  view = rounds.length - 1;
  saveSession();
  renderStage();
  $("[data-stage]").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  systems.forEach((system) => generate(view, system.id));
}

// ---- Events ----------------------------------------------------------------
$("[data-composer]").addEventListener("submit", (event) => {
  event.preventDefault();
  const prompt = $("[data-prompt]").value.trim();
  if (!prompt || isBusy()) return;
  controllers.forEach((controller) => controller.abort());
  rounds = [];
  startRound({ prompt, systems: [...selectedSystems], feedback: [], base: null, baseSystem: null });
});

$("[data-refine]").addEventListener("submit", (event) => {
  event.preventDefault();
  const last = rounds.at(-1);
  const feedback = $("[data-feedback]").value.trim();
  if (!last?.picked || !feedback || isBusy() || rounds.length >= MAX_ROUNDS) return;
  $("[data-feedback]").value = "";
  startRound({ prompt: last.prompt, systems: roundSystems(last).map((system) => system.id), feedback: [...last.feedback, feedback], base: last.results[last.picked].html, baseSystem: last.picked });
});

document.addEventListener("click", async (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.dataset.system) {
    toggleSystem(target.dataset.system);
    return;
  }
  if (target.dataset.example) {
    $("[data-prompt]").value = target.dataset.example;
    $("[data-prompt]").focus();
    return;
  }
  if (target.dataset.view !== undefined) {
    view = Number(target.dataset.view);
    renderStage();
    return;
  }
  const round = rounds[view];
  if (target.dataset.pick) {
    round.picked = target.dataset.pick;
    saveSession();
    renderStage();
    $("[data-feedback]").focus();
    return;
  }
  if (target.dataset.retry) return generate(view, target.dataset.retry);
  const html = round?.results[target.dataset.copy || target.dataset.download || target.dataset.expand]?.html;
  if (target.dataset.copy && html) {
    try { await navigator.clipboard.writeText(html); } catch {
      const field = document.createElement("textarea");
      field.value = html;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    const label = target.querySelector("span");
    label.textContent = t().copied;
    window.setTimeout(() => { label.textContent = t().copyCode; }, 1600);
    return;
  }
  if (target.dataset.download && html) {
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `ondesign-${target.dataset.download}-round-${view + 1}.html` });
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (target.dataset.expand && html) return openDialog(target.dataset.expand, html);
  if (target.dataset.size) return setDialogSize(Number(target.dataset.size));
  if (target.matches("[data-close]")) $("[data-dialog]").close();
  if (target.matches("[data-new]")) {
    controllers.forEach((controller) => controller.abort());
    rounds = [];
    saveSession();
    renderStage();
    $("[data-prompt]").focus();
  }
  return undefined;
});

function openDialog(systemId, html) {
  const dialog = $("[data-dialog]");
  $("[data-dialog-title]").textContent = `${systemName(systemId)} · ${t().round(view + 1)}`;
  $("[data-dialog-frame]").srcdoc = html;
  $("[data-dialog-frame]").title = systemName(systemId);
  setDialogSize(window.innerWidth < 800 ? 390 : 1280);
  dialog.showModal();
}
function setDialogSize(width) {
  $("[data-dialog-frame]").style.width = `${width}px`;
  document.querySelectorAll("[data-size]").forEach((button) => button.setAttribute("aria-pressed", String(Number(button.dataset.size) === width)));
}

$("[data-prompt]").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) $("[data-composer]").requestSubmit();
});
$("[data-feedback]").addEventListener("keydown", (event) => {
  if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) $("[data-refine]").requestSubmit();
});

if (window.image2I18n?.registerPage) window.image2I18n.registerPage(renderStatic);
else renderStatic(new URLSearchParams(location.search).get("lang"));
