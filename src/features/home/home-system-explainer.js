// Design-system explainer rule tour (learn.html #design-system-live).
// Owns only this section's connector wires and the type → color → spacing →
// states highlight loop. The section entrance reveal stays in home.js.
(() => {
  const stage = document.querySelector("[data-system-tour]");
  const app = stage?.querySelector(".system-app");
  if (!stage || !app) return;

  const desktop = matchMedia("(min-width: 1181px)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const SVG_NS = "http://www.w3.org/2000/svg";
  const STEP_MS = 1300;
  const STATE_STEP_MS = 1000;
  const RULE_GAP_MS = 450;

  // Each rule card explains concrete elements on the canvas. `route` decides
  // how the wire enters the target so it never runs across other content.
  const RULES = [
    { rule: "type", side: "left", rest: "title", steps: [
      { item: "title", target: "title" },
      { item: "copy", target: "copy" },
      { item: "eyebrow", target: "eyebrow" },
    ] },
    { rule: "color", side: "right", rest: "status", steps: [
      { item: "cta", target: "cta" },
      { item: "ghost", target: "ghost", route: "below" },
      { item: "status", target: "status", tones: ["success", "info", "warning"] },
    ] },
    { rule: "spacing", side: "left", rest: "gap-2", steps: [
      { item: "gap-1", target: "gap-1" },
      { item: "gap-2", target: "gap-2" },
      { item: "gap-3", target: "gap-3" },
    ] },
    { rule: "states", side: "right", rest: "cta", stepMs: STATE_STEP_MS, steps: [
      { item: "default", target: "cta", state: "default", spec: "Default" },
      { item: "hover", target: "cta", state: "hover", spec: "Hover", cursor: true },
      { item: "active", target: "cta", state: "active", spec: "Active", cursor: true },
      { item: "disabled", target: "cta", state: "disabled", spec: "Disabled" },
    ] },
  ];

  const cards = new Map(RULES.map(({ rule }) => [rule, stage.querySelector(`[data-tour-rule="${rule}"]`)]));
  const targets = new Map([...app.querySelectorAll("[data-tour-target]")].map((node) => [node.dataset.tourTarget, node]));
  const cta = targets.get("cta");
  const status = targets.get("status");
  const cursor = app.querySelector(".system-app-cursor");
  if ([...cards.values()].some((card) => !card)) return;

  targets.forEach((node) => { if (node.dataset.spec) node.dataset.specBase = node.dataset.spec; });

  const wires = new Map();
  const currentTarget = new Map(RULES.map(({ rule, rest }) => [rule, { target: rest }]));
  let svg = null;
  let runId = 0;
  let toneTimer = 0;
  let nextRuleIndex = 0;
  let wired = false;
  let inView = false;
  let hoverRule = null;

  const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

  function buildWires() {
    if (svg) return;
    svg = document.createElementNS(SVG_NS, "svg");
    svg.classList.add("system-tour-wires");
    svg.setAttribute("aria-hidden", "true");
    RULES.forEach(({ rule }) => {
      const group = document.createElementNS(SVG_NS, "g");
      group.classList.add("system-tour-wire");
      group.dataset.rule = rule;
      group.innerHTML = '<path class="wire-base"/><path class="wire-pulse"/><circle class="wire-start" r="3"/><circle class="wire-end" r="3.5"/>';
      svg.append(group);
      wires.set(rule, group);
    });
    stage.append(svg);
  }

  function removeWires() {
    svg?.remove();
    svg = null;
    wires.clear();
    wired = false;
    stage.classList.remove("is-wired");
  }

  // Orthogonal trace with rounded corners. Points keep a fixed count per route
  // so browsers that animate the CSS `d` property can interpolate re-routes.
  function tracePath(points, radius = 12) {
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length - 1; i += 1) {
      const prev = points[i - 1];
      const point = points[i];
      const next = points[i + 1];
      const inLength = Math.hypot(point.x - prev.x, point.y - prev.y);
      const outLength = Math.hypot(next.x - point.x, next.y - point.y);
      const r = Math.min(radius, inLength / 2, outLength / 2);
      const ax = inLength ? point.x - ((point.x - prev.x) / inLength) * r : point.x;
      const ay = inLength ? point.y - ((point.y - prev.y) / inLength) * r : point.y;
      const bx = outLength ? point.x + ((next.x - point.x) / outLength) * r : point.x;
      const by = outLength ? point.y + ((next.y - point.y) / outLength) * r : point.y;
      d += ` L ${ax} ${ay} Q ${point.x} ${point.y} ${bx} ${by}`;
    }
    const last = points[points.length - 1];
    return `${d} L ${last.x} ${last.y}`;
  }

  function routeWire(rule) {
    const group = wires.get(rule);
    const config = RULES.find((entry) => entry.rule === rule);
    const { target: targetKey, route } = currentTarget.get(rule);
    const target = targets.get(targetKey);
    if (!group || !target) return;

    const base = stage.getBoundingClientRect();
    const box = (node) => {
      const rect = node.getBoundingClientRect();
      return { left: rect.left - base.left, right: rect.right - base.left, top: rect.top - base.top, bottom: rect.bottom - base.top, width: rect.width, height: rect.height };
    };
    const card = box(cards.get(rule));
    const canvas = box(app);
    const goal = box(target);
    const fromLeft = config.side === "left";
    const start = { x: fromLeft ? card.right : card.left, y: card.top + card.height / 2 };
    const gutterX = fromLeft ? (card.right + canvas.left) / 2 : (card.left + canvas.right) / 2;
    const goalY = goal.top + goal.height / 2;
    let points;

    if (route === "below") {
      const goalX = goal.left + goal.width / 2;
      const belowY = goal.bottom + 22;
      points = [start, { x: gutterX, y: start.y }, { x: gutterX, y: belowY }, { x: goalX, y: belowY }, { x: goalX, y: goal.bottom + 9 }];
    } else {
      const endX = fromLeft ? goal.left - 12 : goal.right + 12;
      points = [start, { x: gutterX, y: start.y }, { x: gutterX, y: goalY }, { x: endX, y: goalY }];
    }

    const d = tracePath(points);
    const end = points[points.length - 1];
    group.querySelectorAll("path").forEach((path) => path.setAttribute("d", d));
    const length = Math.ceil(group.querySelector(".wire-base").getTotalLength());
    group.style.setProperty("--wire-length", `${length}`);
    group.querySelector(".wire-start").setAttribute("cx", start.x);
    group.querySelector(".wire-start").setAttribute("cy", start.y);
    group.querySelector(".wire-end").setAttribute("cx", end.x);
    group.querySelector(".wire-end").setAttribute("cy", end.y);
  }

  function routeAll() {
    if (!svg) return;
    RULES.forEach(({ rule }) => routeWire(rule));
  }

  function pulse(rule) {
    const group = wires.get(rule);
    if (!group || reducedMotion.matches) return;
    group.classList.remove("is-pulsing");
    void group.getBoundingClientRect();
    group.classList.add("is-pulsing");
  }

  function placeCursor(visible) {
    if (!cursor || !cta) return;
    const canvas = app.getBoundingClientRect();
    if (visible) {
      const rect = cta.getBoundingClientRect();
      cursor.style.setProperty("--cursor-x", `${rect.left - canvas.left + rect.width * .64}px`);
      cursor.style.setProperty("--cursor-y", `${rect.top - canvas.top + rect.height * .52}px`);
    } else {
      cursor.style.setProperty("--cursor-x", `${canvas.width * .78}px`);
      cursor.style.setProperty("--cursor-y", `${canvas.height * .9}px`);
    }
    cursor.classList.toggle("is-visible", visible);
  }

  function clearStep() {
    window.clearInterval(toneTimer);
    stage.querySelectorAll(".is-ruled").forEach((node) => node.classList.remove("is-ruled"));
    stage.querySelectorAll("[data-tour-item].is-current").forEach((node) => node.classList.remove("is-current"));
    targets.forEach((node) => { if (node.dataset.specBase) node.dataset.spec = node.dataset.specBase; });
    if (cta) delete cta.dataset.state;
    if (status) delete status.dataset.tone;
    placeCursor(false);
  }

  function clearTour() {
    clearStep();
    stage.classList.remove("is-touring");
    cards.forEach((card) => card.classList.remove("is-active"));
    wires.forEach((group) => group.classList.remove("is-active", "is-pulsing"));
    RULES.forEach(({ rule, rest }) => currentTarget.set(rule, { target: rest }));
    routeAll();
  }

  function applyStep(config, step) {
    clearStep();
    stage.classList.add("is-touring");
    cards.forEach((card, rule) => card.classList.toggle("is-active", rule === config.rule));
    wires.forEach((group, rule) => group.classList.toggle("is-active", rule === config.rule));

    cards.get(config.rule).querySelector(`[data-tour-item="${step.item}"]`)?.classList.add("is-current");
    const target = targets.get(step.target);
    if (target) {
      if (step.spec) target.dataset.spec = step.spec;
      target.classList.add("is-ruled");
    }
    if (step.state && cta) cta.dataset.state = step.state;
    placeCursor(Boolean(step.cursor));
    if (step.tones && status) {
      let tone = 0;
      status.dataset.tone = step.tones[tone];
      toneTimer = window.setInterval(() => {
        tone = (tone + 1) % step.tones.length;
        status.dataset.tone = step.tones[tone];
      }, 420);
    }

    currentTarget.set(config.rule, { target: step.target, route: step.route });
    routeWire(config.rule);
    pulse(config.rule);
  }

  async function playRule(config, id) {
    for (const step of config.steps) {
      if (id !== runId) return;
      applyStep(config, step);
      await wait(config.stepMs || STEP_MS);
    }
    if (id !== runId) return;
    currentTarget.set(config.rule, { target: config.rest });
    routeWire(config.rule);
    await wait(RULE_GAP_MS);
  }

  async function runLoop() {
    const id = ++runId;
    while (id === runId) {
      const config = RULES[nextRuleIndex];
      await playRule(config, id);
      if (id !== runId) return;
      nextRuleIndex = (nextRuleIndex + 1) % RULES.length;
    }
  }

  async function holdRule(rule) {
    const id = ++runId;
    const config = RULES.find((entry) => entry.rule === rule);
    nextRuleIndex = (RULES.indexOf(config) + 1) % RULES.length;
    if (reducedMotion.matches) {
      applyStep(config, config.steps[0]);
      return;
    }
    while (id === runId) await playRule(config, id);
  }

  function stop() {
    runId += 1;
    clearTour();
  }

  function canLoop() {
    return wired && inView && !hoverRule && !document.hidden && !reducedMotion.matches;
  }

  function resume() {
    if (canLoop()) runLoop();
  }

  async function wireUp() {
    if (wired || !desktop.matches) return;
    buildWires();
    routeAll();
    wired = true;
    // Let the home.js entrance place the cards before the wires draw in.
    await wait(reducedMotion.matches ? 0 : 60);
    routeAll();
    stage.classList.add("is-wired");
    if (!reducedMotion.matches) await wait(1100);
    resume();
  }

  cards.forEach((card, rule) => {
    const enter = () => {
      if (!wired) return;
      hoverRule = rule;
      holdRule(rule);
    };
    const leave = () => {
      if (hoverRule !== rule) return;
      hoverRule = null;
      stop();
      window.setTimeout(resume, 500);
    };
    card.addEventListener("pointerenter", enter);
    card.addEventListener("pointerleave", leave);
    card.addEventListener("focus", enter);
    card.addEventListener("blur", leave);
  });

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (!inView) {
      stop();
      return;
    }
    if (!wired) window.setTimeout(wireUp, reducedMotion.matches ? 0 : 1400);
    else resume();
  }, { threshold: .35 });
  observer.observe(stage);

  const resizeObserver = new ResizeObserver(() => routeAll());
  resizeObserver.observe(stage);
  resizeObserver.observe(app.querySelector(".system-app-stack") || app);

  desktop.addEventListener("change", () => {
    stop();
    if (desktop.matches) {
      if (inView) wireUp();
    } else {
      removeWires();
    }
  });
  reducedMotion.addEventListener("change", () => { stop(); resume(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else resume();
  });
  document.fonts?.ready.then(routeAll);
})();
