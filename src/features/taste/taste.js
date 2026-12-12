// Taste coach page (taste.html).
// The visitor uploads a UI screenshot (or picks a Library sample); the coach
// streams back a JSON review from /api/design-critique (mode "review"):
// overall score, six dimension scores, strengths, issues with fixes and UI
// Dictionary links, a practice exercise and suggested questions. Follow-up
// questions (mode "ask") are answered in short streamed text, grounded in the
// latest review. The conversation lives in the tab's sessionStorage.
import { screenshotToDataUrl, imageFromPaste, imageFromDrop } from "../../core/media/screenshot.js";

const ENDPOINT = "./api/design-critique";
const STORAGE_KEY = "ondesign-taste-session";
const MAX_HISTORY = 12; // matches MAX_HISTORY in api/design-critique.js
const DIMENSIONS = ["hierarchy", "spacing", "typography", "color", "alignment", "consistency"];
const SAMPLES = [
  { src: "./assets/cases/museum-app/video-frames/01-home.webp", zh: "博物馆 App 首页", en: "Museum app home" },
  { src: "./assets/cases/fashion-shopping-app/screen-only/catalog.webp", zh: "时装电商目录页", en: "Fashion store catalog" },
  { src: "./assets/cases/news-app/screen-only/feed.webp", zh: "新闻 App 信息流", en: "News app feed" },
];

const copy = {
  zh: {
    pageTitle: "品味教练 · ONDesign",
    description: "ONDesign 品味教练：上传一张界面截图，AI 设计评审从层级、间距、排版、配色、对齐和一致性六个维度打分，指出最值得改的地方，并给出练眼力的小练习。",
    title: "把截图交给 AI 设计评审，练出好品味",
    lead: "上传一张界面截图，教练会像资深设计师一样逐项点评：哪里好、哪里不对、为什么、怎么改。看得多了，你自己也能一眼看出来。",
    coach: "品味教练",
    newReview: "新评审",
    dropTitle: "上传、粘贴或拖入一张界面截图",
    dropNote: "PNG、JPG 或 WebP，App、网页、后台都可以",
    dropHint: "松开即可上传截图",
    promptLabel: "补充说明或提问",
    placeholderEmpty: "可以补充：这是什么产品、给谁用、你最不满意哪里（可选）",
    placeholderAsk: "问问教练，比如：标题和正文的字号差多少合适？",
    hintNeedImage: "先放一张截图",
    hintReady: "Enter 开始评审",
    hintAsk: "Enter 发送 · 回形针换一张截图重新评审",
    needImage: "先上传一张截图，或者用下面的案例试试。",
    send: "发送",
    stop: "停止",
    note: "截图和你输入的文字会发送给 DeepSeek 的模型生成点评。",
    noteLink: "隐私说明",
    samplesTitle: "没有截图？先用案例库里的界面试试",
    drillsLink: "或者先做 12 道眼力训练题，练练一眼看出好坏 →",
    reviewPrompt: "请帮我评审这个界面。",
    dims: { hierarchy: "视觉层级", spacing: "间距节奏", typography: "排版", color: "配色", alignment: "对齐", consistency: "一致性" },
    steps: ["看整体的视觉层级", "检查间距和节奏", "读排版和字号", "看配色和对比度", "对齐与一致性", "整理最值得改的地方"],
    reviewing: "正在评审…",
    overall: "总分",
    strengths: "做得好的地方",
    issues: (n) => `最值得改的 ${n} 处`,
    severity: { high: "影响大", medium: "中等", low: "小细节" },
    why: "为什么",
    fix: "怎么改",
    learnTerm: (name) => `学习词条：${name}`,
    exercise: "品味练习",
    askNext: "接着问",
    copyReview: "复制评审",
    copied: "已复制评审",
    zoom: "放大截图",
    retry: "重试",
    notUi: "这张图看起来不是界面截图，换一张 App 或网页的截图试试。",
    imageTooBig: "图片太大了，请换一张 15 MB 以内的截图。",
    imageUnreadable: "这张图片打不开，请换 PNG、JPG 或 WebP 格式。",
    errors: {
      not_configured: "品味教练还没有在这个网站上启用（服务器缺少 DeepSeek API key）。",
      invalid_key: "DeepSeek 拒绝了服务器上的 API key。请检查 key 是否正确、是否已被删除。",
      rate_limited: "用得太频繁了，请等几分钟再试。",
      busy: "现在使用的人有点多，请稍后重试。",
      out_of_credit: "模型账户余额不足，暂时无法点评。",
      prompt_too_long: "内容太长了，请控制在 1500 字以内。",
      too_many_rounds: "这次评审已经聊了很多轮，开一个新评审吧。",
      image_too_large: "截图太大了，请换一张小一点的。",
      bad_image: "这张截图无法识别，请换 PNG、JPG 或 WebP 格式。",
      parse: "这次的点评格式不完整，请重试。",
      network: "连不上服务器，请检查网络后重试。",
      no_api: (status) => `请求没有到达本站的 AI 服务器（HTTP ${status}）。如果开着 VPN、代理或广告拦截插件，请关掉后重试；在自己电脑上运行时请用 npm run dev 启动。`,
      default: "这次没有生成成功，请重试。",
    },
  },
  en: {
    pageTitle: "Taste coach · ONDesign",
    description: "ONDesign taste coach: upload a UI screenshot and an AI design reviewer scores hierarchy, spacing, typography, color, alignment and consistency, points out what to fix first, and gives you an exercise to train your eye.",
    title: "Get a design review. Train your UI taste.",
    lead: "Upload a UI screenshot and the coach reviews it like a senior designer: what works, what doesn't, why, and how to fix it. Do it a few times and you'll start seeing it yourself.",
    coach: "Taste coach",
    newReview: "New review",
    dropTitle: "Upload, paste or drop a UI screenshot",
    dropNote: "PNG, JPG or WebP: an app, a website or a dashboard",
    dropHint: "Drop to upload the screenshot",
    promptLabel: "Add context or ask a question",
    placeholderEmpty: "Optional: what the product is, who it's for, what bothers you most",
    placeholderAsk: "Ask the coach, e.g. how much bigger should the title be than the body text?",
    hintNeedImage: "Add a screenshot first",
    hintReady: "Press Enter to start the review",
    hintAsk: "Enter to send · paperclip to review another screenshot",
    needImage: "Upload a screenshot first, or try one of the samples below.",
    send: "Send",
    stop: "Stop",
    note: "Your screenshot and text are sent to DeepSeek's model to write the review.",
    noteLink: "Privacy",
    samplesTitle: "No screenshot? Try a screen from the Library",
    drillsLink: "Or warm up with 12 quick taste drills →",
    reviewPrompt: "Please review this screen.",
    dims: { hierarchy: "Hierarchy", spacing: "Spacing", typography: "Typography", color: "Color", alignment: "Alignment", consistency: "Consistency" },
    steps: ["Reading the visual hierarchy", "Checking spacing and rhythm", "Reading the typography", "Looking at color and contrast", "Alignment and consistency", "Picking what to fix first"],
    reviewing: "Reviewing…",
    overall: "Overall",
    strengths: "What works",
    issues: (n) => `${n} things to fix first`,
    severity: { high: "High impact", medium: "Medium", low: "Detail" },
    why: "Why",
    fix: "How to fix",
    learnTerm: (name) => `Learn the term: ${name}`,
    exercise: "Taste exercise",
    askNext: "Ask next",
    copyReview: "Copy review",
    copied: "Review copied",
    zoom: "Enlarge screenshot",
    retry: "Try again",
    notUi: "This doesn't look like a UI screenshot. Try a screenshot of an app or website.",
    imageTooBig: "That image is too large. Use a screenshot under 15 MB.",
    imageUnreadable: "That image can't be opened. Use a PNG, JPG or WebP.",
    errors: {
      not_configured: "The taste coach is not switched on for this site yet (the server has no DeepSeek API key).",
      invalid_key: "DeepSeek rejected the server's API key. Check that the key is correct and hasn't been deleted.",
      rate_limited: "Too many requests in a short time. Wait a few minutes and try again.",
      busy: "A lot of people are using it right now. Try again shortly.",
      out_of_credit: "The model account is out of credit, so reviews are paused.",
      prompt_too_long: "That's too long. Keep it under 1,500 characters.",
      too_many_rounds: "This review has had a long conversation. Start a new review.",
      image_too_large: "That screenshot is too large. Try a smaller one.",
      bad_image: "That screenshot can't be read. Use a PNG, JPG or WebP.",
      parse: "The review came back incomplete. Try again.",
      network: "Can't reach the server. Check your connection and try again.",
      no_api: (status) => `The request didn't reach this site's AI server (HTTP ${status}). If a VPN, proxy or ad blocker is on, turn it off and try again; to run it on your own computer, start it with npm run dev.`,
      default: "That didn't work. Try again.",
    },
  },
};

const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
let language = "zh";
const t = () => copy[language];

// turns: [{ id, kind: "review", image, context, status, raw, review, error }
//         | { id, kind: "ask", question, status, raw, error }]
// status: "streaming" | "done" | "cut" | "error"
let turns = readSession();
let pendingImage = null;
let controller = null;
let terms = null; // id → { zh, en }, loaded from the UI Dictionary data on first use

function readSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    if (!Array.isArray(saved?.turns)) return [];
    saved.turns.forEach((turn) => { if (turn.status === "streaming") { turn.status = "error"; turn.error = "default"; } });
    return saved.turns;
  } catch {
    return [];
  }
}
function saveSession() {
  // sessionStorage holds about 5 MB: drop older screenshots, then older turns.
  let saved = turns.map((turn) => ({ ...turn }));
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ turns: saved }));
      return;
    } catch {
      const latest = latestReviewIndex(saved);
      const withImage = saved.findIndex((turn, index) => turn.image && index !== latest);
      if (withImage >= 0) saved[withImage].image = null;
      else if (saved.length > 1) saved = saved.slice(1);
      else return;
    }
  }
}
const latestReviewIndex = (list = turns) => list.findLastIndex((turn) => turn.kind === "review");
const latestReview = () => {
  const index = latestReviewIndex();
  return index >= 0 && turns[index].status === "done" && turns[index].review ? turns[index] : null;
};
const isBusy = () => Boolean(controller);

async function loadTerms() {
  if (terms) return terms;
  try {
    const { vocabularyEntries } = await import("../vocabulary/data/index.js");
    terms = Object.fromEntries(vocabularyEntries.map((entry) => [entry.id, { zh: entry.name, en: entry.en || entry.name }]));
  } catch {
    terms = {};
  }
  return terms;
}

// ---- Review parsing --------------------------------------------------------
const clampInt = (value, min, max) => Math.min(max, Math.max(min, Math.round(Number(value) || 0)));
const str = (value) => (typeof value === "string" ? value.trim() : "");

// Models occasionally put a bare " inside a string (around an on-screen label)
// or leave a trailing comma. Escape a quote that doesn't end a value — one not
// followed by , : } or ] — and drop trailing commas, then parse again.
function repairJson(text) {
  let out = "";
  let inString = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (inString && character === "\\") { out += character + (text[index + 1] ?? ""); index += 1; continue; }
    if (character === '"') {
      if (!inString) { inString = true; out += character; continue; }
      const next = text.slice(index + 1).match(/^\s*(.)/)?.[1];
      if (next === undefined || ",:}]".includes(next)) { inString = false; out += character; } else out += '\\"';
      continue;
    }
    out += inString && character === "\n" ? "\\n" : character;
  }
  return out.replace(/,(\s*[}\]])/g, "$1");
}

function parseReview(raw) {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  const json = raw.slice(start, end + 1);
  let data;
  try { data = JSON.parse(json); } catch {
    try { data = JSON.parse(repairJson(json)); } catch { return null; }
  }
  if (!data || typeof data !== "object") return null;
  const byDimension = Object.fromEntries((Array.isArray(data.scores) ? data.scores : []).map((item) => [str(item?.dimension).toLowerCase(), item]));
  const scores = DIMENSIONS.map((dimension) => ({ dimension, score: clampInt(byDimension[dimension]?.score, 1, 10), note: str(byDimension[dimension]?.note) }));
  const issues = (Array.isArray(data.issues) ? data.issues : []).slice(0, 6).map((item) => ({
    title: str(item?.title),
    dimension: DIMENSIONS.includes(str(item?.dimension).toLowerCase()) ? str(item.dimension).toLowerCase() : "",
    severity: ["high", "medium", "low"].includes(str(item?.severity).toLowerCase()) ? str(item.severity).toLowerCase() : "medium",
    where: str(item?.where),
    why: str(item?.why),
    fix: str(item?.fix),
    term: str(item?.term),
  })).filter((item) => item.title && (item.why || item.fix));
  return {
    screen: str(data.screen),
    summary: str(data.summary),
    overall: clampInt(data.overall, 0, 100),
    scores,
    strengths: (Array.isArray(data.strengths) ? data.strengths : []).map(str).filter(Boolean).slice(0, 4),
    issues,
    exercise: { title: str(data.exercise?.title), steps: (Array.isArray(data.exercise?.steps) ? data.exercise.steps : []).map(str).filter(Boolean).slice(0, 5) },
    questions: (Array.isArray(data.questions) ? data.questions : []).map(str).filter(Boolean).slice(0, 3),
  };
}

function reviewAsText(review) {
  const text = t();
  const lines = [`${text.overall} ${review.overall}/100 · ${review.screen}`, review.summary, ""];
  review.scores.forEach((item) => lines.push(`${text.dims[item.dimension]} ${item.score}/10 — ${item.note}`));
  if (review.strengths.length) lines.push("", `${text.strengths}:`, ...review.strengths.map((item) => `- ${item}`));
  if (review.issues.length) {
    lines.push("", `${text.issues(review.issues.length)}:`);
    review.issues.forEach((item, index) => lines.push(`${index + 1}. ${item.title} (${text.severity[item.severity]})`, `   ${item.where}`, `   ${text.why}: ${item.why}`, `   ${text.fix}: ${item.fix}`));
  }
  if (review.exercise.steps.length) lines.push("", `${text.exercise} · ${review.exercise.title}`, ...review.exercise.steps.map((step, index) => `${index + 1}. ${step}`));
  return lines.join("\n");
}

// Short answers: paragraphs, "- " / "1. " lists and **bold**. Escaped first.
function formatAnswer(raw) {
  return raw.trim().split(/\n{2,}/).map((block) => {
    const lines = block.split("\n").filter((line) => line.trim());
    const inline = (line) => escapeHtml(line).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    if (lines.length && lines.every((line) => /^\s*([-*•]|\d+[.)、])\s+/.test(line))) {
      const ordered = /^\s*\d/.test(lines[0]);
      const items = lines.map((line) => `<li>${inline(line.replace(/^\s*([-*•]|\d+[.)、])\s+/, ""))}</li>`).join("");
      return ordered ? `<ol>${items}</ol>` : `<ul>${items}</ul>`;
    }
    return `<p>${lines.map(inline).join("<br>")}</p>`;
  }).join("");
}

const stripTrailer = (raw) => raw.replace(/\n?<!--coach:[a-z]+-->\s*$/, "");

// ---- Rendering -------------------------------------------------------------
const AVATAR = '<img class="taste-avatar" src="./assets/branding/ondesign-mark.webp" width="96" height="103" alt="">';

function userMarkup(turn) {
  const text = t();
  if (turn.kind === "review") {
    return `<div class="taste-user"><div class="taste-bubble">
      ${turn.image ? `<button type="button" class="taste-shot" data-zoom="${turn.id}" aria-label="${escapeHtml(text.zoom)}"><img src="${escapeHtml(turn.image)}" alt=""></button>` : ""}
      ${turn.context ? `<p>${escapeHtml(turn.context)}</p>` : ""}
    </div></div>`;
  }
  return `<div class="taste-user"><div class="taste-bubble"><p>${escapeHtml(turn.question)}</p></div></div>`;
}

function progressMarkup(turn) {
  const text = t();
  // About 3,000 characters for a full review; advance a step every 500.
  const step = Math.min(text.steps.length - 1, Math.floor((turn.raw || "").length / 500));
  return `<div class="taste-progress">
    <p class="taste-progress-title">${escapeHtml(text.reviewing)}</p>
    <ol>${text.steps.map((label, index) => `<li data-state="${index < step ? "done" : index === step ? "active" : "todo"}">${escapeHtml(label)}</li>`).join("")}</ol>
  </div>`;
}

function errorMarkup(turn) {
  const text = t();
  return `<div class="taste-error"><p>${escapeHtml(typeof (text.errors[turn.error] || text.errors.default) === "function" ? text.errors[turn.error](turn.httpStatus || "?") : text.errors[turn.error] || text.errors.default)}</p><button type="button" class="taste-chip" data-retry="${turn.id}">${escapeHtml(text.retry)}</button></div>`;
}

function scoreTone(value, max) {
  const ratio = value / max;
  return ratio >= 0.75 ? "good" : ratio >= 0.5 ? "fair" : "poor";
}

function reviewMarkup(turn, isLatest) {
  const text = t();
  const review = turn.review;
  if (!review.issues.length && review.overall === 0) {
    return `<div class="taste-error"><p>${escapeHtml(review.summary || text.notUi)}</p></div>`;
  }
  const term = (id) => {
    const entry = terms?.[id];
    return entry ? `<a class="taste-term" href="./vocabulary.html?term=${encodeURIComponent(id)}">${escapeHtml(text.learnTerm(entry[language]))} <span aria-hidden="true">→</span></a>` : "";
  };
  return `<article class="taste-review">
    <header class="taste-review-head">
      <div class="taste-score" data-tone="${scoreTone(review.overall, 100)}" style="--score: ${review.overall}" role="img" aria-label="${escapeHtml(`${text.overall} ${review.overall} / 100`)}">
        <strong>${review.overall}</strong><small>/100</small>
      </div>
      <div class="taste-review-intro">
        ${review.screen ? `<p class="taste-screen">${escapeHtml(review.screen)}</p>` : ""}
        <p class="taste-summary">${escapeHtml(review.summary)}</p>
      </div>
    </header>
    <ul class="taste-dims">${review.scores.map((item) => `<li data-tone="${scoreTone(item.score, 10)}">
      <span class="taste-dim-name">${escapeHtml(text.dims[item.dimension])}</span>
      <span class="taste-dim-bar" aria-hidden="true"><i style="width: ${item.score * 10}%"></i></span>
      <span class="taste-dim-score">${item.score}<small>/10</small></span>
      ${item.note ? `<span class="taste-dim-note">${escapeHtml(item.note)}</span>` : ""}
    </li>`).join("")}</ul>
    ${review.strengths.length ? `<section class="taste-section"><h3>${escapeHtml(text.strengths)}</h3><ul class="taste-strengths">${review.strengths.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>` : ""}
    ${review.issues.length ? `<section class="taste-section"><h3>${escapeHtml(text.issues(review.issues.length))}</h3><ol class="taste-issues">${review.issues.map((item) => `<li class="taste-issue" data-severity="${item.severity}">
      <div class="taste-issue-tags"><span class="taste-severity">${escapeHtml(text.severity[item.severity])}</span>${item.dimension ? `<span class="taste-tag">${escapeHtml(text.dims[item.dimension])}</span>` : ""}</div>
      <h4>${escapeHtml(item.title)}</h4>
      ${item.where ? `<p class="taste-where">${escapeHtml(item.where)}</p>` : ""}
      ${item.why ? `<p class="taste-why"><span>${escapeHtml(text.why)}</span>${escapeHtml(item.why)}</p>` : ""}
      ${item.fix ? `<p class="taste-fix"><span>${escapeHtml(text.fix)}</span>${escapeHtml(item.fix)}</p>` : ""}
      ${term(item.term)}
    </li>`).join("")}</ol></section>` : ""}
    ${review.exercise.steps.length ? `<section class="taste-section taste-exercise"><h3>${escapeHtml(text.exercise)}${review.exercise.title ? ` · ${escapeHtml(review.exercise.title)}` : ""}</h3><ol>${review.exercise.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol></section>` : ""}
    <footer class="taste-review-foot">
      ${isLatest && review.questions.length ? `<div class="taste-questions"><span>${escapeHtml(text.askNext)}</span>${review.questions.map((question) => `<button type="button" class="taste-chip" data-question="${escapeHtml(question)}">${escapeHtml(question)}</button>`).join("")}</div>` : ""}
      <button type="button" class="taste-tool" data-copy="${turn.id}">${escapeHtml(text.copyReview)}</button>
    </footer>
  </article>`;
}

function replyMarkup(turn, isLatest) {
  if (turn.status === "error") return errorMarkup(turn);
  if (turn.kind === "review") return turn.status === "streaming" ? progressMarkup(turn) : turn.review ? reviewMarkup(turn, isLatest) : errorMarkup({ ...turn, error: "parse" });
  const body = formatAnswer(stripTrailer(turn.raw || ""));
  return `<div class="taste-answer${turn.status === "streaming" ? " is-streaming" : ""}">${body || '<p class="taste-typing" aria-hidden="true"><i></i><i></i><i></i></p>'}</div>`;
}

function renderTurn(turn) {
  const node = $(`[data-turn="${turn.id}"] [data-reply]`);
  if (!node) return;
  const latest = turns[latestReviewIndex()];
  node.innerHTML = replyMarkup(turn, turn === latest);
}

function renderThread() {
  $("[data-app]").dataset.state = turns.length ? "chat" : "empty";
  const thread = $("[data-thread]");
  const key = `${turns.map((turn) => turn.id).join(",")}|${language}`;
  if (thread.dataset.key !== key) {
    thread.innerHTML = turns.map((turn) => `<section class="taste-turn" id="turn-${turn.id}" data-turn="${turn.id}">${userMarkup(turn)}<div class="taste-reply">${AVATAR}<div class="taste-reply-body" data-reply></div></div></section>`).join("");
    thread.dataset.key = key;
  }
  turns.forEach(renderTurn);
}

function renderComposer() {
  const text = t();
  const review = latestReview();
  const prompt = $("[data-prompt]");
  const empty = !turns.length;
  prompt.placeholder = review && !pendingImage ? text.placeholderAsk : text.placeholderEmpty;
  $("[data-attachment]").hidden = !pendingImage;
  if (pendingImage) $("[data-attachment-image]").src = pendingImage;
  $("[data-attach-large]").hidden = Boolean(pendingImage) || !empty;
  $("[data-composer-hint]").textContent = pendingImage ? text.hintReady : review ? text.hintAsk : text.hintNeedImage;
  const busy = isBusy();
  const submit = $("[data-submit]");
  submit.dataset.mode = busy ? "stop" : "send";
  submit.disabled = !busy && !pendingImage && !(review && prompt.value.trim());
  $("[data-submit-label]").textContent = busy ? text.stop : text.send;
  submit.title = busy ? text.stop : text.send;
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
  $("[data-dimension-list]").innerHTML = DIMENSIONS.map((dimension) => `<li>${escapeHtml(text.dims[dimension])}</li>`).join("");
  $("[data-samples]").innerHTML = SAMPLES.map((sample, index) => `<button type="button" class="taste-sample" data-sample="${index}"><img src="${sample.src}" alt="" loading="lazy"><span>${escapeHtml(sample[language])}</span></button>`).join("");
  renderThread();
  renderComposer();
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
  prompt.style.height = `${Math.min(prompt.scrollHeight, 200)}px`;
}

async function loadImage(blob) {
  try {
    pendingImage = await screenshotToDataUrl(blob);
  } catch (error) {
    return toast(error.message === "too_large" ? t().imageTooBig : t().imageUnreadable);
  }
  renderComposer();
  $("[data-prompt]").focus();
  return undefined;
}

// ---- Requests --------------------------------------------------------------
function askPayload(turn) {
  const index = turns.indexOf(turn);
  const reviewIndex = turns.slice(0, index).findLastIndex((item) => item.kind === "review");
  const review = turns[reviewIndex];
  const history = turns.slice(reviewIndex + 1, index)
    .filter((item) => item.kind === "ask" && item.status === "done")
    .flatMap((item) => [{ role: "user", content: item.question }, { role: "assistant", content: stripTrailer(item.raw) }])
    .slice(-MAX_HISTORY);
  return { mode: "ask", image: review?.image || undefined, context: review?.context || undefined, review: JSON.stringify(review?.review || {}), history, question: turn.question, language };
}

async function run(turn, attempt = 1) {
  turn.status = "streaming";
  turn.raw = "";
  turn.error = null;
  controller = new AbortController();
  renderTurn(turn);
  renderComposer();
  try {
    const body = turn.kind === "review"
      ? { mode: "review", image: turn.image, context: turn.context || undefined, language }
      : askPayload(turn);
    const response = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal, body: JSON.stringify(body) });
    if (!response.ok || !response.body) {
      const data = await response.json().catch(() => ({}));
      turn.status = "error";
      turn.error = data.error || (response.status === 413 ? "image_too_large" : "no_api");
      turn.httpStatus = response.status;
    } else {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        turn.raw += decoder.decode(value, { stream: true });
        renderTurn(turn);
      }
      const finished = /<!--coach:done-->\s*$/.test(turn.raw);
      if (turn.kind === "review") {
        await loadTerms();
        turn.review = parseReview(stripTrailer(turn.raw));
        // An unreadable review is retried once automatically.
        if (!turn.review && attempt === 1) {
          controller = null;
          return run(turn, 2);
        }
        turn.status = turn.review ? "done" : "error";
        if (!turn.review) turn.error = "parse";
      } else {
        turn.status = finished ? "done" : "cut";
      }
    }
  } catch (error) {
    if (turn.kind === "ask" && turn.raw) turn.status = "cut";
    else { turn.status = "error"; turn.error = error.name === "AbortError" ? "default" : "network"; }
  }
  controller = null;
  saveSession();
  renderThread();
  renderComposer();
  window.image2Analytics?.track?.("taste_coach", { mode: turn.kind, status: turn.status });
}

function send() {
  const prompt = $("[data-prompt]");
  const text = prompt.value.trim();
  if (isBusy()) return;
  let turn;
  if (pendingImage) {
    turn = { id: uid(), kind: "review", image: pendingImage, context: text };
  } else if (text && latestReview()) {
    turn = { id: uid(), kind: "ask", question: text };
  } else {
    toast(t().needImage);
    return;
  }
  turns.push(turn);
  pendingImage = null;
  prompt.value = "";
  autoresize();
  renderThread();
  $(`[data-turn="${turn.id}"]`)?.scrollIntoView({ block: "start", behavior: reducedMotion() ? "auto" : "smooth" });
  run(turn);
}

// ---- Events ----------------------------------------------------------------
const prompt = $("[data-prompt]");
const composer = $("[data-composer]");

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  if (isBusy()) controller.abort();
  else send();
});
prompt.addEventListener("input", () => { autoresize(); renderComposer(); });
prompt.addEventListener("keydown", (event) => {
  // Enter sends, Shift+Enter adds a line; never send while an IME is composing.
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    composer.requestSubmit();
  }
});
prompt.addEventListener("paste", (event) => {
  const file = imageFromPaste(event);
  if (file) { event.preventDefault(); loadImage(file); }
});
$("[data-file]").addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) loadImage(file);
  event.target.value = "";
});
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

document.addEventListener("click", async (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  const data = target.dataset;
  if (target.matches("[data-attach], [data-attach-large]")) return $("[data-file]").click();
  if (target.matches("[data-remove-image]")) { pendingImage = null; renderComposer(); return prompt.focus(); }
  if (data.sample !== undefined) {
    try {
      const response = await fetch(SAMPLES[Number(data.sample)].src);
      await loadImage(await response.blob());
    } catch {
      toast(t().imageUnreadable);
    }
    return undefined;
  }
  if (data.question) {
    if (isBusy()) return undefined;
    prompt.value = data.question;
    return send();
  }
  if (data.retry) {
    const turn = turns.find((item) => item.id === data.retry);
    return turn && !isBusy() ? run(turn) : undefined;
  }
  if (data.copy) {
    const turn = turns.find((item) => item.id === data.copy);
    if (!turn?.review) return undefined;
    try { await navigator.clipboard.writeText(reviewAsText(turn.review)); } catch {}
    return toast(t().copied);
  }
  if (data.zoom) {
    const turn = turns.find((item) => item.id === data.zoom);
    if (!turn?.image) return undefined;
    $("[data-dialog-image]").src = turn.image;
    return $("[data-dialog]").showModal();
  }
  if (target.matches("[data-close]")) return $("[data-dialog]").close();
  if (target.matches("[data-new]")) {
    controller?.abort();
    turns = [];
    pendingImage = null;
    saveSession();
    renderThread();
    renderComposer();
    window.scrollTo({ top: 0 });
    return prompt.focus();
  }
  return undefined;
});
$("[data-dialog]").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

// Restored reviews need the term names before they render their links.
if (turns.length) loadTerms().then(renderThread);
if (window.image2I18n?.registerPage) window.image2I18n.registerPage(renderStatic);
else renderStatic(new URLSearchParams(location.search).get("lang"));
