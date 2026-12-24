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
    board.classList.toggle("is-filtered", cat !== "all");
  }

  let nextChange = Infinity;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const allOf = new Set(); // past months shown in full

  function render() {
    const now = Date.now();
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
    for (const m of past.querySelectorAll(".dl-month")) m.classList.toggle("is-all", allOf.has(m.dataset.month));
    // The next moment anything starts or ends: a timer target or a single deal's own end.
    nextChange = Math.min(Infinity, ...[...board.querySelectorAll("[data-dl-timer]")].map((t) => +t.dataset.dlTimer),
      ...[...board.querySelectorAll(".dl-row:not(.is-over)")].map((r) => +r.dataset.end));
    apply();
    tick();
  }

  /** Roll one digit: the old one leaves upwards while the new one comes in from below. */
  function roll(digit, value) {
    const old = digit.textContent;
    if (old === value) return;
    digit.textContent = value;
    if (still || document.hidden || !digit.animate) return;
    const ghost = document.createElement("span");
    ghost.textContent = old;
    ghost.className = "dl-t-old";
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.left = `${digit.offsetLeft}px`;
    digit.after(ghost);
    digit.animate([{ transform: "translateY(70%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: EASE });
    ghost.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(-70%)", opacity: 0 }], { duration: 420, easing: EASE, fill: "forwards" }).finished.then(() => ghost.remove(), () => ghost.remove());
  }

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
          const digits = b.querySelectorAll("i");
          if (digits.length !== v.length) b.innerHTML = [...v].map((n) => `<i>${n}</i>`).join("");
          else digits.forEach((d, i) => roll(d, v[i]));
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
    if (cat === b.dataset.cat) return;
    cat = b.dataset.cat;
    apply();
    if (still) return;
    for (const list of board.querySelectorAll(".dl-rows")) {
      [...list.querySelectorAll(".dl-row:not([hidden])")].forEach((r, i) => r.animate?.([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: Math.min(i, 6) * 25, easing: EASE, fill: "backwards" }));
    }
  });
  past.addEventListener("click", (e) => {
    const b = e.target.closest(".dl-more");
    if (!b) return;
    const m = b.closest(".dl-month");
    allOf.add(m.dataset.month);
    m.classList.add("is-all");
    // The button is gone now, so keyboard focus moves to the first day it revealed.
    const row = m.querySelector(".is-more");
    if (row) { row.tabIndex = -1; row.focus({ preventScroll: true }); }
  });
  render();
  setInterval(tick, 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
})();
