// Info pages (About / Contact / Privacy).
// Owns only the bilingual copy swap and the copy-to-clipboard buttons.
// Chinese and English share one DOM: every translatable element carries
// data-zh / data-en, and aria labels carry data-zh-label / data-en-label.
(() => {
  const copyTimers = new WeakMap();

  function applyLanguage(language) {
    const key = language === "en" ? "en" : "zh";
    document.querySelectorAll("[data-zh][data-en]").forEach((element) => {
      const value = element.dataset[key];
      if (element.tagName === "META") element.content = value;
      else element.textContent = value;
    });
    document.querySelectorAll("[data-zh-label][data-en-label]").forEach((element) => {
      element.setAttribute("aria-label", key === "en" ? element.dataset.enLabel : element.dataset.zhLabel);
    });
  }

  async function copyText(button) {
    const value = button.dataset.copy;
    const done = button.querySelector("[data-copy-done]");
    const idle = button.querySelector("[data-copy-idle]");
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
      document.execCommand("copy");
      field.remove();
    }
    if (!done || !idle) return;
    idle.hidden = true;
    done.hidden = false;
    window.clearTimeout(copyTimers.get(button));
    copyTimers.set(button, window.setTimeout(() => {
      idle.hidden = false;
      done.hidden = true;
    }, 1800));
  }

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", () => copyText(button));
  });

  if (window.image2I18n?.registerPage) window.image2I18n.registerPage(applyLanguage);
  else applyLanguage(document.documentElement.lang === "en" ? "en" : "zh");
})();
