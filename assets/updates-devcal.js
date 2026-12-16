/*!
 * Ported from Rare UI subscription-calendar (https://rareui.com)
 * Copyright (c) 2026 Swami Malode. MIT + Commons Clause License Condition v1.0 + Attribution.
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software. Credit: https://rareui.com
 */
// /updates devaluation calendar: a month grid that marks the day each devaluation takes
// effect with the bank's logo and a red dot, and opens a sheet listing what changes that day.
// Vanilla port of rare-ui's subscription-calendar. Dates come from `effective:` in each
// devaluation's Markdown (see docs/publishing-updates.md). updates.js calls sync() on render.
(() => {
  const host = document.getElementById("up-devcal");
  if (!host) return;
  const core = window.UpdatesCore;
  const esc = core ? core.esc : (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const MAX_DOTS = 3;
  const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ICON = {
    prev: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
    next: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  };

  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dateOf = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
  // Dates are IST calendar days; the viewer's local "today" is close enough for marking.
  const todayKey = () => keyOf(new Date());
  const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const daysBetween = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 864e5);

  let entries = null;
  let byDay = new Map();
  let month = null;
  let bounds = null;
  let openKey = null;
  let built = false;
  let els = {};

  function status(key) {
    const n = daysBetween(todayKey(), key);
    if (n === 0) return "From today";
    if (n === 1) return "Tomorrow";
    if (n > 1) return `In ${n} days`;
    return "In effect";
  }

  function collect(items) {
    const out = [];
    for (const item of items) {
      if (!Array.isArray(item.effective)) continue;
      for (const e of item.effective) {
        out.push({
          date: e.date,
          label: e.label,
          bank: item.issuer || item.merchant || "",
          title: item.title,
          href: item.page ? `/updates/${item.slug}` : `/updates#${item.slug}`,
          logo: item.tile && item.tile.logo,
          invert: Boolean(item.tile && item.tile.invertOnDark),
        });
      }
    }
    out.sort((a, b) => a.date.localeCompare(b.date) || a.bank.localeCompare(b.bank));
    return out;
  }

  const logo = (e, cls) => e.logo
    ? `<img class="${cls}" src="${esc(e.logo)}" alt="" width="40" height="40" loading="lazy" decoding="async"${e.invert ? " data-invert-dark" : ""}>`
    : `<span class="${cls} dc-initial">${esc((e.bank || "?").charAt(0))}</span>`;

  function build() {
    host.innerHTML = `
      <div class="dc-intro">
        <h2 class="dc-title" id="dc-title">Devaluation calendar</h2>
        <p class="dc-dek">The day each change takes effect. Tap a date to see what changes.</p>
        <div class="dc-next-wrap"></div>
      </div>
      <div class="dc" data-slot="subscription-calendar">
        <div class="dc-body">
          <div class="dc-head">
            <div class="dc-head-l">
              <p class="dc-month" aria-live="polite"></p>
              <div class="dc-nav">
                <button type="button" class="dc-arrow" data-step="-1" aria-label="Previous month">${ICON.prev}</button>
                <button type="button" class="dc-arrow" data-step="1" aria-label="Next month">${ICON.next}</button>
              </div>
            </div>
            <div class="dc-summary"><p class="dc-sum-label">This month</p><p class="dc-sum-value"></p></div>
          </div>
          <div class="dc-weekdays" aria-hidden="true">${WEEKDAYS.map((d) => `<span>${d}</span>`).join("")}</div>
          <div class="dc-gridwrap"></div>
        </div>
        <div class="dc-sheet" role="dialog" aria-modal="true" hidden></div>
      </div>`;
    els = {
      root: host.querySelector(".dc"),
      body: host.querySelector(".dc-body"),
      month: host.querySelector(".dc-month"),
      sum: host.querySelector(".dc-sum-value"),
      wrap: host.querySelector(".dc-gridwrap"),
      sheet: host.querySelector(".dc-sheet"),
      next: host.querySelector(".dc-next-wrap"),
      prev: host.querySelector('[data-step="-1"]'),
      fwd: host.querySelector('[data-step="1"]'),
    };
    host.setAttribute("aria-labelledby", "dc-title");

    host.addEventListener("click", (event) => {
      const arrow = event.target.closest(".dc-arrow");
      if (arrow && !arrow.disabled) { shift(Number(arrow.dataset.step)); return; }
      const day = event.target.closest(".dc-day");
      if (day) { open(day.dataset.day, day); return; }
      if (event.target.closest(".dc-close")) close();
    });
    window.addEventListener("pageshow", (event) => { if (event.persisted) close(true); });
    host.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && openKey) { event.stopPropagation(); close(); }
    });
    built = true;
  }

  function renderNext() {
    const today = todayKey();
    const soon = entries.filter((e) => e.date >= today).slice(0, 3);
    els.next.innerHTML = soon.length
      ? `<h3 class="dc-next-title">Coming up</h3><ol class="dc-next">${soon.map((e) => `
          <li><a class="dc-next-item" href="${esc(e.href)}">
            <span class="dc-next-date"><span>${dateOf(e.date).toLocaleDateString("en-IN", { day: "numeric" })}</span>${dateOf(e.date).toLocaleDateString("en-IN", { month: "short" })}</span>
            <span class="dc-next-text"><span class="dc-next-bank">${esc(e.bank)}</span><span class="dc-next-label">${esc(e.label)}</span></span>
            <span class="dc-next-when">${status(e.date)}</span>
          </a></li>`).join("")}</ol>`
      : '<p class="dc-dek">No dated changes coming up right now.</p>';
  }

  function gridHtml() {
    const year = month.getFullYear(), m = month.getMonth();
    const leading = (month.getDay() + 6) % 7; // Monday first
    const days = new Date(year, m + 1, 0).getDate();
    const cells = Math.ceil((leading + days) / 7) * 7;
    const today = todayKey();
    let html = "";
    for (let i = 0; i < cells; i++) {
      const day = i - leading + 1;
      if (day < 1 || day > days) { html += '<span class="dc-blank" aria-hidden="true"></span>'; continue; }
      const key = keyOf(new Date(year, m, day));
      const list = byDay.get(key) || [];
      const label = dateOf(key).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      const aria = list.length ? `${label}, ${list.map((e) => `${e.bank}: ${e.label}`).join("; ")}` : label;
      const dots = list.slice(0, MAX_DOTS).map(() => "<span></span>").join("");
      html += `<div class="dc-cell">${openKey === key ? '<span class="dc-slot" aria-hidden="true"></span>' : `<button type="button" class="dc-day${list.length ? " has-items" : ""}${key < today ? " is-past" : ""}${key === today ? " is-today" : ""}" data-day="${key}" aria-label="${esc(aria)}" aria-haspopup="dialog"${key === today ? ' aria-current="date"' : ""}>
        ${list[0] ? `<span class="dc-icon" aria-hidden="true">${logo(list[0], "dc-icon-img")}</span>` : ""}
        ${dots ? `<span class="dc-dots" aria-hidden="true">${dots}</span>` : ""}
        <span class="dc-num" aria-hidden="true">${pad(day)}</span>
      </button>`}</div>`;
    }
    return `<div class="dc-grid" aria-label="${esc(month.toLocaleDateString("en-IN", { month: "long", year: "numeric" }))}">${html}</div>`;
  }

  function monthHtml() {
    const label = month.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
    return `<span class="dc-month-in">${label} <span class="dc-year">${month.getFullYear()}</span></span>`;
  }

  function syncHead() {
    const prefix = `${month.getFullYear()}-${pad(month.getMonth() + 1)}`;
    const n = entries.filter((e) => e.date.startsWith(prefix)).length;
    els.sum.textContent = n === 1 ? "1 change" : `${n} changes`;
    els.prev.disabled = month <= bounds.min;
    els.fwd.disabled = month >= bounds.max;
  }

  function paint() {
    els.month.innerHTML = monthHtml();
    els.wrap.innerHTML = gridHtml();
    syncHead();
  }

  function shift(step) {
    const next = new Date(month.getFullYear(), month.getMonth() + step, 1);
    if (next < bounds.min || next > bounds.max) return;
    month = next;
    if (reduced() || !els.wrap.animate) { paint(); return; }

    // Month label rolls vertically; the grid drifts sideways with a light blur.
    const oldLabel = els.month.firstElementChild;
    const oldGrid = els.wrap.firstElementChild;
    const fromH = els.wrap.offsetHeight;
    els.month.insertAdjacentHTML("beforeend", monthHtml());
    els.wrap.insertAdjacentHTML("beforeend", gridHtml());
    const newLabel = els.month.lastElementChild;
    const newGrid = els.wrap.lastElementChild;
    oldLabel.classList.add("is-leaving");
    oldGrid.classList.add("is-leaving");
    const toH = newGrid.offsetHeight;
    syncHead();

    const leave = { duration: 160, easing: EASE_OUT, fill: "forwards" };
    const slide = { duration: 420, easing: EASE_OUT };
    oldLabel.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${step > 0 ? -100 : 100}%)`, opacity: 0 }], leave).finished.then(() => oldLabel.remove(), () => oldLabel.remove());
    newLabel.animate([{ transform: `translateY(${step > 0 ? 100 : -100}%)`, opacity: 0 }, { transform: "none", opacity: 1 }], slide);
    oldGrid.animate([{ transform: "none", opacity: 1, filter: "blur(0)" }, { transform: `translateX(${step * -16}px)`, opacity: 0, filter: "blur(3px)" }], leave).finished.then(() => oldGrid.remove(), () => oldGrid.remove());
    setTimeout(() => { oldLabel.remove(); oldGrid.remove(); }, 300);
    newGrid.animate([{ transform: `translateX(${step * 24}px)`, opacity: 0, filter: "blur(3px)" }, { transform: "none", opacity: 1, filter: "blur(0)" }], slide);
    if (fromH !== toH) els.wrap.animate([{ height: `${fromH}px` }, { height: `${toH}px` }], slide);
  }

  function open(key, tile) {
    if (openKey) { close(true); tile = els.wrap.querySelector(`[data-day="${key}"]`) || tile; }
    els.sheet.getAnimations?.().forEach((a) => a.cancel());
    els.sheet.style.pointerEvents = "";
    const list = byDay.get(key) || [];
    const d = dateOf(key);
    const box = els.root.getBoundingClientRect();
    const t = tile.getBoundingClientRect();
    // The sheet sits 8px outside the calendar, so it blooms from the day's centre shifted by that inset.
    const origin = `${t.left - box.left + t.width / 2 + 8}px ${t.top - box.top + t.height / 2 + 8}px`;
    const count = list.length === 0 ? "Changes" : list.length === 1 ? "1 change" : `${list.length} changes`;
    els.sheet.setAttribute("aria-label", d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }));
    els.sheet.innerHTML = `
      <div class="dc-sheet-head">
        <div>
          <p class="dc-sheet-wd">${d.toLocaleDateString("en-IN", { weekday: "long" })}</p>
          <p class="dc-sheet-date"><span class="dc-sheet-day">${pad(d.getDate())}</span><span class="dc-sheet-my">${d.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span></p>
        </div>
        <button type="button" class="dc-close" aria-label="Close">${ICON.close}</button>
      </div>
      <p class="dc-sheet-count">${count}</p>
      ${list.length ? `<ul class="dc-rows">${list.map((e) => `
        <li><a class="dc-row" href="${esc(e.href)}">
          <span class="dc-row-logo" aria-hidden="true">${logo(e, "dc-row-img")}</span>
          <span class="dc-row-text">
            <span class="dc-row-bank">${esc(e.bank)}<span class="dc-row-dot" aria-hidden="true"></span></span>
            <span class="dc-row-label">${esc(e.label)}</span>
          </span>
          <span class="dc-row-when">${status(key)}</span>
        </a></li>`).join("")}</ul>` : '<p class="dc-empty">No devaluations take effect this day.</p>'}`;
    openKey = key;
    els.body.inert = true;
    const slot = document.createElement("span");
    slot.className = "dc-slot";
    slot.setAttribute("aria-hidden", "true");
    tile.replaceWith(slot);
    els.sheet.hidden = false;
    els.sheet.style.transformOrigin = origin;
    if (!reduced() && els.sheet.animate) {
      els.sheet.animate([{ opacity: 0, transform: "scale(0.94)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 380, easing: EASE_OUT });
    } else if (els.sheet.animate) {
      els.sheet.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
    }
    els.sheet.querySelector(".dc-close").focus({ preventScroll: true });
  }

  function close(instant) {
    if (!openKey) return;
    const key = openKey;
    openKey = null;
    // Finish exactly once, on the animation's end or a timer, whichever comes first: if a browser
    // never settles the animation, an invisible sheet must not stay over the grid and eat clicks.
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      els.sheet.getAnimations?.().forEach((a) => a.cancel());
      els.sheet.style.pointerEvents = "";
      els.sheet.hidden = true;
      els.sheet.innerHTML = "";
      els.body.inert = false;
      els.wrap.innerHTML = gridHtml();
      if (!instant) els.wrap.querySelector(`[data-day="${key}"]`)?.focus({ preventScroll: true });
    };
    if (instant || !els.sheet.animate) { finish(); return; }
    const frames = reduced()
      ? [{ opacity: 1 }, { opacity: 0 }]
      : [{ opacity: 1, transform: "none", filter: "blur(0)" }, { opacity: 0, transform: "scale(0.97)", filter: "blur(6px)" }];
    const duration = reduced() ? 120 : 180;
    els.sheet.style.pointerEvents = "none";
    els.sheet.animate(frames, { duration, easing: EASE_OUT, fill: "forwards" }).finished.then(finish, finish);
    setTimeout(finish, duration + 120);
  }

  function setup(items) {
    entries = collect(items);
    byDay = new Map();
    for (const e of entries) byDay.set(e.date, [...(byDay.get(e.date) || []), e]);
    const today = todayKey();
    const upcoming = entries.find((e) => e.date >= today);
    const now = monthStart(new Date());
    month = upcoming ? monthStart(dateOf(upcoming.date)) : now;
    const first = entries.length ? monthStart(dateOf(entries[0].date)) : now;
    const last = entries.length ? monthStart(dateOf(entries[entries.length - 1].date)) : now;
    bounds = { min: first < now ? first : now, max: last > now ? last : now };
    if (!built) build();
    renderNext();
    paint();
  }

  window.UpdatesDevCal = {
    sync(items, show) {
      if (!show) {
        if (!host.hidden) { close(true); host.hidden = true; }
        return;
      }
      if (items && !entries) setup(items);
      if (entries) host.hidden = false;
    },
  };
})();
