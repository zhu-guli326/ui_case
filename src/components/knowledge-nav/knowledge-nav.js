// Knowledge pages header (Library, Skills / Design tools, UI Dictionary).
// Renders a compact tab bar between the four destinations and the current
// page's own header (label, title, intro) with the shared .page-tabs /
// .page-head styles, so each page opens on its own content instead of a
// repeated directory.
const destinations = [
  { id: 'library', href: './library.html', zh: ['案例库', '从真实界面中找到下一个方向：App 与网页案例都能打开可点击 Demo，看懂它为什么好看，再拿去当参考。'], en: ['Case library', 'Find your next direction in real interfaces: open an interactive demo of each app or website case, see why it works, and use it as a reference.'] },
  { id: 'SKILL', href: './skills.html', zh: ['设计 Skills', '把设计经验变成 AI 的能力：挑一个装进你的 AI 工具，让它按专业设计师的方式出图、写界面。'], en: ['Design skills', 'Turn design expertise into AI capabilities: add one to your AI tool so it designs and builds screens like a professional.'] },
  { id: 'WEB', href: './skills.html?mode=WEB', zh: ['设计工具', '精选设计网站与工具：动效、灵感、组件和素材，帮你把设计做得更进一步。'], en: ['Design tools', 'Curated design websites and tools for motion, inspiration, components and assets.'] },
  { id: 'vocabulary', href: './vocabulary.html', zh: ['UI 词典', '常见界面词条配真实示例：先看懂界面，再用准确的词告诉 AI 你想要什么。'], en: ['UI dictionary', 'Common interface terms with real examples: understand screens, then tell AI exactly what you want.'] },
];

class KnowledgeNav extends HTMLElement {
  connectedCallback() {
    this.render = this.render.bind(this);
    this.handleClick = this.handleClick.bind(this);
    this.render();
    this.addEventListener('click', this.handleClick);
    window.addEventListener('image2:languagechange', this.render);
    window.addEventListener('image2:directorychange', this.render);
    window.addEventListener('popstate', this.render);
  }

  disconnectedCallback() {
    this.removeEventListener('click', this.handleClick);
    window.removeEventListener('image2:languagechange', this.render);
    window.removeEventListener('image2:directorychange', this.render);
    window.removeEventListener('popstate', this.render);
  }

  // On the Skills page, switching between Skills and Design tools is handled in
  // place by the page (no reload) when it accepts the request.
  handleClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('[data-knowledge-mode]');
    if (!link || location.pathname.split('/').pop() !== 'skills.html') return;
    const request = new CustomEvent('image2:directorymoderequest', { cancelable: true, detail: { mode: link.dataset.knowledgeMode } });
    if (!window.dispatchEvent(request)) event.preventDefault();
  }

  render() {
    const lang = window.image2I18n?.language === 'en' ? 'en' : 'zh';
    const page = location.pathname.split('/').pop();
    const active = page === 'skills.html' ? (new URLSearchParams(location.search).get('mode') === 'WEB' ? 'WEB' : 'SKILL') : page?.replace('.html', '');
    const current = destinations.find((item) => item.id === active) || destinations[0];
    const href = (path) => {
      const url = new URL(path, location.href);
      url.searchParams.set('lang', lang);
      return `${url.pathname.split('/').pop()}${url.search}`;
    };
    const [title, lead] = current[lang];
    this.innerHTML = `<nav class="page-tabs" aria-label="${lang === 'en' ? 'Knowledge library' : '知识库'}">
        ${destinations.map((item) => `<a href="${href(item.href)}"${item.id === 'WEB' || item.id === 'SKILL' ? ` data-knowledge-mode="${item.id}"` : ''}${item.id === current.id ? ' aria-current="page"' : ''}>${item[lang][0]}</a>`).join('')}
      </nav>
      <header class="page-head">
        <p class="page-head-kicker">${lang === 'en' ? 'Knowledge library' : '知识库 · Knowledge library'}</p>
        <h1>${title}</h1>
        <p class="page-head-lead">${lead}</p>
      </header>`;
  }
}

customElements.define('image2-knowledge-nav', KnowledgeNav);
