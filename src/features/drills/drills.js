// Taste drills page (drills.html).
// A round shows the built-in drills (drills-data.js) in random order. Each
// drill draws the same small screen twice, one version breaking a design
// principle; the better one lands on a random side. After a pick the page
// explains why, gives a rule to remember and links the UI Dictionary term.
// The round in progress lives in sessionStorage; lifetime results per drill
// (for accuracy and per-principle scores) live in localStorage.
import { DRILLS, PRINCIPLES, FRAME_CSS } from "./drills-data.js";

const ROUND_KEY = "ondesign-drills-round";
const PROGRESS_KEY = "ondesign-drills-progress";

const copy = {
  zh: {
    pageTitle: "眼力训练 · ONDesign",
    description: "ONDesign 眼力训练：同一个界面的两个版本只差一个设计原则，选出更好的那个，看懂为什么，练出一眼看出好坏的品味。",
    title: "眼力训练：哪个更好？",
    lead: "每题是同一个界面的两个版本，只差一个设计原则。凭直觉选出更好的那个，再看为什么。",
    statProgress: "进度",
    statStreak: "连对",
    statAccuracy: "累计正确率",
    dims: { hierarchy: "视觉层级", spacing: "间距节奏", typography: "排版", color: "配色", alignment: "对齐", consistency: "一致性" },
    hint: "点击更好的版本，或按 A / B 键",
    option: (letter) => `版本 ${letter}`,
    better: "更好的版本",
    yourPick: "你的选择",
    correct: "答对了",
    wrong: "这次没选中，再看一眼",
    rule: "记住",
    learnTerm: (name) => `学习词条：${name}`,
    next: "下一题",
    finish: "看本轮结果",
    summaryKicker: "本轮完成",
    summaryTitle: (score, total) => `答对 ${score} / ${total} 题`,
    summaryLead: (weak) => weak ? `最需要多练的是「${weak}」。下次看到界面时，先专门观察这一点。` : "每个原则都答对了，眼力很好！试着用品味教练评审你自己做的界面。",
    principleScore: (right, total) => `${right} / ${total}`,
    restart: "再练一轮",
    toCoach: "用品味教练评审你自己的界面",
  },
  en: {
    pageTitle: "Taste drills · ONDesign",
    description: "ONDesign taste drills: two versions of the same screen differ in one design principle. Pick the better one, see why, and train your eye.",
    title: "Taste drills: which is better?",
    lead: "Each round shows two versions of the same screen that differ in one design principle. Pick the better one on instinct, then see why.",
    statProgress: "Progress",
    statStreak: "Streak",
    statAccuracy: "Accuracy so far",
    dims: { hierarchy: "Hierarchy", spacing: "Spacing", typography: "Typography", color: "Color", alignment: "Alignment", consistency: "Consistency" },
    hint: "Click the better version, or press A / B",
    option: (letter) => `Version ${letter}`,
    better: "Better version",
    yourPick: "Your pick",
    correct: "Correct",
    wrong: "Not this time. Take another look",
    rule: "Remember",
    learnTerm: (name) => `Learn the term: ${name}`,
    next: "Next",
    finish: "See results",
    summaryKicker: "Round complete",
    summaryTitle: (score, total) => `${score} of ${total} correct`,
    summaryLead: (weak) => weak ? `${weak} needs the most practice. Next time you look at a screen, check that first.` : "You got every principle right. Try reviewing your own screens with the taste coach.",
    principleScore: (right, total) => `${right} / ${total}`,
    restart: "Practice again",
    toCoach: "Review your own screen with the taste coach",
  },
};

const $ = (selector, root = document) => root.querySelector(selector);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
let language = "zh";
const t = () => copy[language];
const byId = Object.fromEntries(DRILLS.map((drill) => [drill.id, drill]));
let terms = null;

// round = { order: [{ id, goodSide: 0 | 1 }], index, answers: { [id]: { pick, correct } } }
let round = readRound();
let progress = readProgress();
saveRound();

function shuffle(list) {
  const copyList = [...list];
  for (let index = copyList.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copyList[index], copyList[other]] = [copyList[other], copyList[index]];
  }
  return copyList;
}
function newRound() {
  return { order: shuffle(DRILLS).map((drill) => ({ id: drill.id, goodSide: Math.random() < 0.5 ? 0 : 1 })), index: 0, answers: {} };
}
function readRound() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(ROUND_KEY) || "null");
    if (saved?.order?.length === DRILLS.length && saved.order.every((item) => byId[item.id])) return saved;
  } catch {}
  return newRound();
}
function saveRound() {
  try { sessionStorage.setItem(ROUND_KEY, JSON.stringify(round)); } catch {}
}
// progress = { results: { [drillId]: { right, total } }, best }
function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "null");
    if (saved && typeof saved.results === "object") return saved;
  } catch {}
  return { results: {}, best: 0 };
}
function saveProgress() {
  try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress)); } catch {}
}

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

const frameDoc = (drill, good) => `<!doctype html><html lang="${language === "en" ? "en" : "zh-CN"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${FRAME_CSS}</style></head><body>${drill.render(good, language)}</body></html>`;

function streak() {
  let count = 0;
  for (let index = round.index - (current() && round.answers[current().id] ? 0 : 1); index >= 0; index -= 1) {
    const answer = round.answers[round.order[index]?.id];
    if (!answer?.correct) break;
    count += 1;
  }
  return count;
}
const current = () => round.order[round.index];

function renderStats() {
  const answered = Object.keys(round.answers).length;
  $('[data-stat="progress"]').textContent = `${answered} / ${round.order.length}`;
  $('[data-stat="streak"]').textContent = String(streak());
  const totals = Object.values(progress.results).reduce((sum, item) => ({ right: sum.right + item.right, total: sum.total + item.total }), { right: 0, total: 0 });
  $('[data-stat="accuracy"]').textContent = totals.total ? `${Math.round((totals.right / totals.total) * 100)}%` : "–";
  $("[data-progress-bar]").style.width = `${(answered / round.order.length) * 100}%`;
}

function renderDrill() {
  const text = t();
  const done = round.index >= round.order.length;
  $("[data-stage]").hidden = done;
  $("[data-summary]").hidden = !done;
  renderStats();
  if (done) return renderSummary();
  const item = current();
  const drill = byId[item.id];
  const local = drill[language];
  const answer = round.answers[item.id];
  $("[data-principle]").textContent = `${text.dims[drill.principle]} · ${round.index + 1} / ${round.order.length}`;
  $("[data-question]").textContent = local.question;
  $("[data-hint]").textContent = text.hint;
  $("[data-hint]").hidden = Boolean(answer);
  const options = $("[data-options]");
  const key = `${item.id}|${language}`;
  if (options.dataset.key !== key) {
    options.dataset.key = key;
    options.setAttribute("aria-label", local.question);
    options.innerHTML = [0, 1].map((side) => {
      const letter = side === 0 ? "A" : "B";
      return `<button type="button" class="drills-option" data-side="${side}">
        <span class="drills-option-head"><strong>${escapeHtml(text.option(letter))}</strong><span class="drills-badge" data-badge></span></span>
        <span class="drills-frame"><iframe sandbox="" tabindex="-1" aria-hidden="true" title=""></iframe></span>
      </button>`;
    }).join("");
    options.querySelectorAll("iframe").forEach((frame, side) => { frame.srcdoc = frameDoc(drill, side === item.goodSide); });
  }
  options.querySelectorAll("[data-side]").forEach((button) => {
    const side = Number(button.dataset.side);
    const good = side === item.goodSide;
    const picked = answer?.pick === side;
    button.disabled = Boolean(answer);
    button.dataset.state = !answer ? "open" : good ? "better" : picked ? "wrong" : "worse";
    button.setAttribute("aria-label", `${text.option(side === 0 ? "A" : "B")}${answer ? ` · ${good ? text.better : ""}${picked ? ` · ${text.yourPick}` : ""}` : ""}`);
    $("[data-badge]", button).textContent = !answer ? "" : good ? `✓ ${text.better}` : picked ? text.yourPick : "";
  });
  renderAnswer(drill, answer);
}

function renderAnswer(drill, answer) {
  const text = t();
  const panel = $("[data-answer]");
  panel.hidden = !answer;
  if (!answer) return;
  const local = drill[language];
  panel.dataset.correct = String(answer.correct);
  $("[data-verdict]").textContent = answer.correct ? `✓ ${text.correct}` : text.wrong;
  $("[data-answer-title]").textContent = local.title;
  $("[data-why]").textContent = local.why;
  $("[data-rule]").textContent = local.rule;
  const term = terms?.[drill.term];
  const link = $("[data-term]");
  link.hidden = !term;
  if (term) {
    link.href = `./vocabulary.html?term=${encodeURIComponent(drill.term)}`;
    link.textContent = `${text.learnTerm(term[language])} →`;
  }
  $("[data-next]").textContent = round.index === round.order.length - 1 ? text.finish : text.next;
}

function renderSummary() {
  const text = t();
  const score = round.order.filter((item) => round.answers[item.id]?.correct).length;
  $("[data-summary-title]").textContent = text.summaryTitle(score, round.order.length);
  const perPrinciple = PRINCIPLES.map((principle) => {
    const items = round.order.filter((item) => byId[item.id].principle === principle);
    const right = items.filter((item) => round.answers[item.id]?.correct).length;
    return { principle, right, total: items.length };
  }).filter((row) => row.total);
  const weakest = [...perPrinciple].sort((a, b) => a.right / a.total - b.right / b.total)[0];
  $("[data-summary-lead]").textContent = text.summaryLead(weakest && weakest.right < weakest.total ? text.dims[weakest.principle] : "");
  $("[data-principles]").innerHTML = perPrinciple.map((row) => `<li data-full="${row.right === row.total}">
    <span>${escapeHtml(text.dims[row.principle])}</span>
    <span class="drills-bar" aria-hidden="true"><i style="width: ${(row.right / row.total) * 100}%"></i></span>
    <strong>${escapeHtml(text.principleScore(row.right, row.total))}</strong>
  </li>`).join("");
}

function pick(side) {
  const item = current();
  if (!item || round.answers[item.id]) return;
  const correct = side === item.goodSide;
  round.answers[item.id] = { pick: side, correct };
  const record = progress.results[item.id] || { right: 0, total: 0 };
  progress.results[item.id] = { right: record.right + (correct ? 1 : 0), total: record.total + 1 };
  progress.best = Math.max(progress.best || 0, streak());
  saveRound();
  saveProgress();
  renderDrill();
  $("[data-next]").focus({ preventScroll: true });
  $("[data-answer]").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  window.image2Analytics?.track?.("taste_drill", { drill: item.id, correct });
}

function next() {
  if (!round.answers[current()?.id]) return;
  round.index += 1;
  saveRound();
  renderDrill();
  window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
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
  renderDrill();
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.dataset.side !== undefined) return pick(Number(target.dataset.side));
  if (target.matches("[data-next]")) return next();
  if (target.matches("[data-restart]")) {
    round = newRound();
    saveRound();
    renderDrill();
    window.scrollTo({ top: 0 });
  }
  return undefined;
});
document.addEventListener("keydown", (event) => {
  if (event.target.closest?.("input, textarea") || event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === "a" || event.key === "ArrowLeft") pick(0);
  else if (key === "b" || event.key === "ArrowRight") pick(1);
  else if (event.key === "Enter" && !$("[data-answer]").hidden && document.activeElement?.tagName !== "A") { event.preventDefault(); next(); }
});

loadTerms().then(() => renderDrill());
if (window.image2I18n?.registerPage) window.image2I18n.registerPage(renderStatic);
else renderStatic(new URLSearchParams(location.search).get("lang"));
