import {
  repositories,
  repositoriesEn,
  categoryLabels,
  skillVisuals,
  skillOfficialPages
} from "./skills-data.js";

// Skill detail page. The `repo` query parameter identifies one record in
// skills-data.js. Everything renders through render(language), which is
// registered with the global language switch, so switching language updates
// the page in place.
(() => {
  const params = new URLSearchParams(window.location.search);
  const slug = params.get("repo") || "Leonxlnx/taste-skill";
  const index = repositories.findIndex((item) => item.slug === slug);
  const base = index >= 0 ? repositories[index] : null;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);

  const copy = {
    zh: {
      back: "全部 Skills",
      copyCommand: "复制安装命令",
      copy: "复制",
      copied: "已复制",
      copyFailed: "复制失败",
      outcomeLabel: "它帮你做到",
      usageTitle: "两步开始使用",
      stepInstallTitle: "安装",
      stepInstallBody: "把仓库克隆到本地 Skills 目录。",
      stepPromptTitle: "描述你的任务",
      stepPromptBody: "在 Codex、Claude Code 或其他 Agent 中说明目标，并引用这个 Skill。",
      sourceTitle: "使用前了解来源",
      sourceBody: "本站整理公开仓库的信息与使用入口，不会自动执行仓库代码，也不代表已完成安全审计。安装或使用前，请阅读原始来源的说明和代码。",
      openGithub: "在 GitHub 查看",
      openOfficial: "打开官方页面",
      facts: "关于这个 Skill",
      repository: "仓库",
      updated: "最近更新",
      category: "分类",
      bestFor: "适合",
      recent: "近期更新",
      pageTitle: (title) => `${title} · 设计 Skill · ONDesign`,
      description: (title) => `${title}：设计 Skill 的适用场景、安装命令与提示词。`,
      prompt: (title) => `请使用 ${title} Skill 帮我完成以下任务：[描述产品、用户、限制条件和预期结果]。在开始实现前，先说明关键设计判断。`,
      notFound: "没有找到这个 Skill",
      notFoundBody: (value) => `链接里的「${value}」不在 Skills 目录中。请回到全部 Skills 重新选择。`
    },
    en: {
      back: "All skills",
      copyCommand: "Copy install command",
      copy: "Copy",
      copied: "Copied",
      copyFailed: "Copy failed",
      outcomeLabel: "What it helps you do",
      usageTitle: "Start in two steps",
      stepInstallTitle: "Install",
      stepInstallBody: "Clone the repository into your local Skills directory.",
      stepPromptTitle: "Describe your task",
      stepPromptBody: "State your goal in Codex, Claude Code or another agent, and reference this skill.",
      sourceTitle: "Know the source before you use it",
      sourceBody: "This page organizes public repository information and links. It does not run repository code and is not a security audit. Read the original documentation and code before installing or using it.",
      openGithub: "View on GitHub",
      openOfficial: "Open official page",
      facts: "About this skill",
      repository: "Repository",
      updated: "Last updated",
      category: "Category",
      bestFor: "Best for",
      recent: "Recently",
      pageTitle: (title) => `${title} · Design skill · ONDesign`,
      description: (title) => `${title}: when to use this design skill, its install command and a prompt to start with.`,
      prompt: (title) => `Use the ${title} skill to help me with this task: [describe the product, users, constraints and desired outcome]. Explain the key design decisions before implementation.`,
      notFound: "Skill not found",
      notFoundBody: (value) => `"${value}" from the link is not in the Skills directory. Go back to all skills and choose again.`
    }
  };

  const repoName = slug.split("/").pop();
  const command = `git clone https://github.com/${slug}.git ~/.codex/skills/${repoName}`;
  const sourceUrl = skillOfficialPages[slug] || `https://github.com/${slug}`;
  const sourceIsGithub = sourceUrl.startsWith("https://github.com/");
  let language = "zh";
  let stats = { stars: null, updatedAt: null };
  let mediaRendered = false;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]);
  }

  function formatNumber(value) {
    return value >= 1000 ? `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k` : String(value ?? "—");
  }

  function formatDate(value) {
    if (!value) return copy[language].recent;
    return new Intl.DateTimeFormat(language === "en" ? "en" : "zh-CN", { year: "numeric", month: "short", day: "numeric" }).format(new Date(value));
  }

  function localizedItem() {
    const translated = language === "en" ? (repositoriesEn[index] || base) : base;
    return { ...base, fallback: translated?.fallback || base.fallback, focus: translated?.focus || base.focus };
  }

  function backHref() {
    const backParams = new URLSearchParams();
    ["mode", "sort", "categories", "q"].forEach((key) => {
      const value = params.get(key);
      if (value) backParams.set(key, value);
    });
    backParams.set("lang", language);
    return `./skills.html?${backParams.toString()}`;
  }

  // Preview: the skill's own detail media, else its directory cover, else the outcome tile alone.
  function renderMedia(item) {
    const figure = $("[data-media]");
    const frame = $("[data-media-frame]");
    if (mediaRendered || !figure || !frame) return;
    mediaRendered = true;
    const derivedCover = `./assets/skills/repositories/${slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.jpg`;
    const poster = item.coverImage ? ` poster="${escapeHtml(item.coverImage)}"` : "";
    let markup = "";
    if (item.detailMediaSrc && item.detailMediaType === "video") markup = `<video src="${escapeHtml(item.detailMediaSrc)}"${poster} autoplay muted loop playsinline preload="metadata"></video>`;
    else if (item.detailMediaSrc) markup = `<img src="${escapeHtml(item.detailMediaSrc)}" alt="" decoding="async">`;
    else if (item.coverType === "video" && item.coverSrc) markup = `<video src="${escapeHtml(item.coverSrc)}"${poster} autoplay muted loop playsinline preload="metadata"></video>`;
    else markup = `<img src="${escapeHtml(item.coverImage || derivedCover)}" alt="" decoding="async">`;
    frame.innerHTML = markup;
    const media = frame.firstElementChild;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches && media?.tagName === "VIDEO") {
      media.removeAttribute("autoplay");
      media.pause();
      media.controls = true;
    }
    media?.addEventListener("error", () => {
      figure.classList.add("is-media-missing");
      frame.innerHTML = "";
    }, { once: true });
  }

  function render(nextLanguage) {
    language = nextLanguage === "en" ? "en" : "zh";
    const text = copy[language];
    document.documentElement.lang = language === "en" ? "en" : "zh-CN";
    $$("[data-text]").forEach((node) => {
      const value = text[node.dataset.text];
      if (typeof value === "string") node.textContent = value;
    });
    const back = $("[data-back-link]");
    if (back) back.href = backHref();

    if (!base) {
      document.title = `${text.notFound} · ONDesign`;
      $("[data-title]").textContent = text.notFound;
      $("[data-description]").textContent = text.notFoundBody(slug);
      document.body.classList.add("is-not-found");
      $$("[data-copy-command], [data-copy-prompt]").forEach((button) => { button.disabled = true; });
      $$("[data-source-link]").forEach((link) => { link.removeAttribute("href"); link.hidden = true; });
      return;
    }

    const item = localizedItem();
    const categoryLabel = categoryLabels[item.category]?.[language] || item.category;
    const outcome = skillVisuals[slug]?.[language] || item.focus;
    document.title = text.pageTitle(item.title);
    $('meta[name="description"]')?.setAttribute("content", text.description(item.title));
    $("[data-title]").textContent = item.title;
    $("[data-description]").textContent = item.fallback;
    $("[data-category-label]").textContent = categoryLabel;
    $("[data-side-category]").textContent = categoryLabel;
    $("[data-repository]").textContent = slug;
    $("[data-focus]").textContent = item.focus;
    $("[data-outcome]").textContent = outcome.replace(/\n/g, "");
    $("[data-command]").textContent = command;
    $("[data-prompt]").textContent = text.prompt(item.title);
    $$("[data-source-link]").forEach((link) => { link.href = sourceUrl; });
    $$("[data-source-label]").forEach((label) => { label.textContent = sourceIsGithub ? text.openGithub : text.openOfficial; });

    const focusTags = item.focus.split(/\s*\/\s*/).filter(Boolean);
    const extraTags = Array.isArray(item.extraTags?.[language]) ? item.extraTags[language] : [];
    $("[data-tags]").innerHTML = [...new Set([...extraTags, ...focusTags])].map((tag) => `<span>${escapeHtml(tag)}</span>`).join("");

    $("[data-stars]").textContent = Number.isFinite(stats.stars) ? formatNumber(stats.stars) : (stats.starsLabel || "—");
    $("[data-updated]").textContent = formatDate(stats.updatedAt);
    renderMedia(item);
  }

  async function copyValue(button, value) {
    const label = button.querySelector("span") || button;
    const original = label.textContent;
    let ok = true;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = document.createElement("textarea");
      field.value = value;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      ok = document.execCommand("copy");
      field.remove();
    }
    label.textContent = ok ? copy[language].copied : copy[language].copyFailed;
    button.classList.toggle("is-copied", ok);
    window.setTimeout(() => {
      label.textContent = original;
      button.classList.remove("is-copied");
    }, 1600);
  }

  $$("[data-copy-command]").forEach((button) => button.addEventListener("click", () => copyValue(button, command)));
  $$("[data-copy-prompt]").forEach((button) => button.addEventListener("click", () => copyValue(button, copy[language].prompt(base?.title || repoName))));

  if (window.image2I18n?.registerPage) window.image2I18n.registerPage(render);
  else render(params.get("lang"));

  if (!base) return;

  const statsCacheKey = "ondesign-skill-repository-stats-v1";
  try {
    const cached = JSON.parse(localStorage.getItem(statsCacheKey) || "null")?.items?.[slug];
    if (cached) stats = { stars: cached.stars, starsLabel: cached.starsLabel, updatedAt: cached.updatedAt };
    render(language);
  } catch {}

  fetch(`https://api.github.com/repos/${slug}`, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" })
    .then((response) => response.ok ? response.json() : Promise.reject())
    .then((repo) => {
      stats = { stars: repo.stargazers_count, updatedAt: repo.pushed_at };
      render(language);
    })
    .catch(() => fetch(`https://img.shields.io/github/stars/${slug}.json`, { cache: "no-store" })
      .then((response) => response.ok ? response.json() : Promise.reject())
      .then((badge) => {
        if (badge.message) {
          stats = { ...stats, starsLabel: badge.message };
          render(language);
        }
      })
      .catch(() => {}));
})();
