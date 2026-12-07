/* /deals in the browser: re-renders the baked lists with the real time (so a deal that ended after
 * the last build moves to "Past deals"), keeps the countdowns ticking and filters by app.
 * Markup and logic live in deals-core.js; data in deals-data.js. */
(function () {
  const C = window.DealsCore;
  const data = window.DAILY_DEALS;
  const live = document.querySelector("[data-dl-live]");
  const past = document.querySelector("[data-dl-past]");
  if (!C || !data || !live || !past) return;
  document.documentElement.classList.add("dl-js");

  const tabs = [...document.querySelectorAll(".dl-tab")];
  let view = new URLSearchParams(location.search).get("app");
  if (!["cred", "slice"].includes(view)) view = "all";

  function apply() {
    for (const t of tabs) t.setAttribute("aria-pressed", String(t.dataset.view === view));
    let shown = 0;
    for (const d of live.querySelectorAll(".dl-drop")) {
      const on = view === "all" || d.dataset.source === view;
      d.hidden = !on;
      if (on) shown++;
    }
    for (const r of past.querySelectorAll(".dl-past-row")) r.hidden = !(view === "all" || r.dataset.source === view);
    for (const m of past.querySelectorAll(".dl-month")) m.hidden = !m.querySelector(".dl-past-row:not([hidden])");
    const none = live.querySelector(".dl-none");
    if (none) none.hidden = shown > 0 || !live.querySelector(".dl-drop");
  }

  function render() {
    const now = Date.now();
    const n = C.counts(data, now);
    live.innerHTML = C.liveHTML(data, now) + `<p class="dl-none" hidden>No live ${view === "slice" ? "slice Spark" : "CRED"} deals right now.</p>`;
    // Keep the months the reader opened.
    const open = new Set([...past.querySelectorAll(".dl-month[open] summary span:first-child")].map((s) => s.textContent));
    past.innerHTML = C.archiveHTML(data, now);
    if (open.size) for (const m of past.querySelectorAll(".dl-month")) m.open = open.has(m.querySelector("summary span").textContent);
    const bar = document.querySelector(".dl-tabs");
    if (bar) bar.hidden = n.all === 0;
    for (const t of tabs) {
      const c = t.querySelector(".dl-tab-count");
      if (c) c.textContent = n[t.dataset.view];
    }
    apply();
  }

  // Countdown text only; a full re-render when something starts or ends.
  function tick() {
    const now = Date.now();
    let changed = false;
    for (const el of live.querySelectorAll("[data-dl-end]")) {
      const end = +el.dataset.dlEnd;
      if (end <= now) { changed = true; break; }
      const b = el.querySelector("b");
      if (b) b.textContent = C.fmtLeft(end - now);
    }
    for (const el of live.querySelectorAll("[data-dl-start], [data-dl-deal-end]")) {
      const t = +(el.dataset.dlStart || el.dataset.dlDealEnd);
      if (t <= now && !el.classList.contains("is-over")) { changed = true; break; }
    }
    if (changed) render();
  }

  for (const t of tabs) {
    t.addEventListener("click", () => {
      view = t.dataset.view;
      const url = new URL(location.href);
      if (view === "all") url.searchParams.delete("app");
      else url.searchParams.set("app", view);
      history.replaceState(null, "", url);
      apply();
    });
  }
  render();
  setInterval(tick, 30e3);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
})();
