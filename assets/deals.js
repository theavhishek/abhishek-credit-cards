/* /deals in the browser: re-renders the baked board with the real time, ticks every timer each
 * second, moves ended deals to "Past deals" on time, and filters by category.
 * Markup and logic live in deals-core.js; data in deals-data.js. */
(function () {
  const C = window.DealsCore;
  const data = window.DAILY_DEALS;
  const board = document.querySelector("[data-dl-board]");
  const past = document.querySelector("[data-dl-past]");
  const cats = document.querySelector(".dl-cats");
  const sw = document.querySelector(".dl-switch");
  const pastf = document.querySelector(".dl-pastf");
  if (!C || !data || !board || !past) return;
  document.documentElement.classList.add("dl-js");
  let cat = "all";
  let app = "cred";

  function apply() {
    for (const b of cats.querySelectorAll(".dl-cat")) b.setAttribute("aria-pressed", String(b.dataset.cat === cat));
    for (const drop of board.querySelectorAll(".dl-drop")) {
      let shown = 0;
      for (const r of drop.querySelectorAll(".dl-row")) {
        const on = cat === "all" || r.dataset.cat === cat;
        r.hidden = !on;
        if (on) shown++;
      }
      drop.querySelector(".dl-none").hidden = shown > 0;
    }
  }

  let nextChange = Infinity;
  let mountCountdowns;
  let unmountCountdowns;

  function upgradeCountdowns() {
    unmountCountdowns = mountCountdowns?.(board, tick);
  }

  function render() {
    const now = Date.now();
    unmountCountdowns?.();
    board.innerHTML = C.boardHTML(data, now);
    if (sw) sw.innerHTML = C.switchHTML(data, now, app);
    cats.innerHTML = C.catsHTML(data, now);
    if (![...cats.querySelectorAll(".dl-cat")].some((b) => b.dataset.cat === cat)) cat = "all";
    const open = new Set([...past.querySelectorAll(".dl-month[open] summary span:first-child")].map((s) => s.textContent));
    const src = past.dataset.src || "all";
    past.innerHTML = C.archiveHTML(src === "all" ? data : { ...data, drops: data.drops.filter((d) => d.source === src) }, now);
    if (open.size) for (const m of past.querySelectorAll(".dl-month")) m.open = open.has(m.querySelector("summary span").textContent);
    const first = past.querySelector(".dl-month");
    if (first && !past.querySelector(".dl-month[open]")) first.open = true;
    // The next moment anything starts or ends: a timer target or a single deal's own end.
    nextChange = Math.min(Infinity, ...[...board.querySelectorAll("[data-dl-timer]")].map((t) => +t.dataset.dlTimer),
      ...[...board.querySelectorAll(".dl-row:not(.is-over)")].map((r) => +r.dataset.end));
    apply();
    upgradeCountdowns();
    tick();
  }

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function tick() {
    const now = Date.now();
    if (now >= nextChange) return render();
    for (const t of board.querySelectorAll("[data-dl-timer]")) {
      const left = +t.dataset.dlTimer - now;
      const clockEl = t.querySelector(".dl-timer-clock");
      if (clockEl) {
        const c = C.clock(left);
        for (const b of clockEl.querySelectorAll("b[data-u]")) {
          const v = String(c[b.dataset.u]);
          if (b.textContent !== v) {
            b.textContent = v;
            if (!still && b.animate) b.animate([{ transform: "translateY(-0.35em)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
          }
        }
        const label = `${t.querySelector(".dl-timer-label").textContent} ${C.fmtLeft(left)}`;
        if (clockEl.getAttribute("aria-label") !== label) clockEl.setAttribute("aria-label", label);
      }
      t.classList.toggle("is-soon", left < 3600e3);
      const bar = t.querySelector(".dl-timer-bar i");
      if (bar) bar.style.setProperty("--left", Math.min(1, Math.max(0, left / (+t.dataset.dlTimer - +t.dataset.dlFrom))).toFixed(4));
    }
  }

  if (sw) sw.addEventListener("click", (e) => {
    const b = e.target.closest(".dl-sw");
    if (!b) return;
    app = b.dataset.app;
    board.dataset.show = app;
    for (const x of sw.querySelectorAll(".dl-sw")) x.setAttribute("aria-pressed", String(x === b));
  });
  if (pastf) pastf.addEventListener("click", (e) => {
    const b = e.target.closest(".dl-cat");
    if (!b) return;
    past.dataset.src = b.dataset.src;
    for (const x of pastf.querySelectorAll(".dl-cat")) x.setAttribute("aria-pressed", String(x === b));
    render();
  });
  cats.addEventListener("click", (e) => {
    const b = e.target.closest(".dl-cat");
    if (!b) return;
    cat = b.dataset.cat;
    apply();
  });
  render();
  if (board.querySelector("[data-dl-timer]")) {
    import("./deals-countdown.js?v=1").then((module) => {
      mountCountdowns = module.mountCountdowns;
      upgradeCountdowns();
    }).catch(() => {
      // The baked timer stays functional if the enhancement fails to load.
    });
  }
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
})();
