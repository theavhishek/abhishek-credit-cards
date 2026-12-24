/* Site-wide deals bar: rotates the live CRED Deal of the Day and slice Spark with a live countdown,
 * pauses on hover, focus or a hidden tab, and hides until the next India day when dismissed.
 * A no-React port of the UI Arc announcement bar. Data: assets/deals-bar.json, written by
 * `pnpm build:deals` from deals-data.js. Without JavaScript the bar shows its baked fallback line. */
(function () {
  const bar = document.getElementById("dealsBar");
  if (!bar || bar.hidden) return;
  const viewport = bar.querySelector(".db-viewport");
  const close = bar.querySelector(".db-close");
  const KEY = "avh-deals-bar-hidden-until";
  const IST = 330 * 60e3;
  const INTERVAL = 6000;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const fallback = viewport.innerHTML;
  const dealsHref = viewport.querySelector(".db-cta").getAttribute("href");

  // Dismiss: hide until midnight India time, so the next day's deals show again.
  close.addEventListener("click", () => {
    const end = Math.floor((Date.now() + IST) / 864e5 + 1) * 864e5 - IST;
    try { localStorage.setItem(KEY, String(end)); } catch (e) { /* storage can be blocked */ }
    stop();
    clearTimeout(tickTimer);
    bar.style.height = bar.offsetHeight + "px";
    void bar.offsetHeight;
    bar.classList.add("is-closing");
    bar.style.height = reduced.matches ? "" : "0px";
    setTimeout(() => { bar.hidden = true; bar.style.height = ""; }, reduced.matches ? 150 : 340);
  });

  const APPS = {
    cred: { name: "CRED", program: "Deal of the Day", unit: ["gift card", "gift cards"], when: "" },
    slice: { name: "slice", program: "Spark", unit: ["offer", "offers"], when: " this week" },
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  let drops = [];
  let list = [];
  let index = 0;
  let face = null;
  let rotateTimer = 0;
  let tickTimer = 0;
  let left = INTERVAL;
  let startedAt = 0;
  const paused = { hover: false, focus: false, hidden: document.visibilityState === "hidden", away: false };

  function faceHTML(d, i, total) {
    const app = APPS[d.source];
    // Phones keep the program name and the best figure, with the count shown on wider screens.
    const count = `${d.count} ${app.unit[d.count === 1 ? 0 : 1]}${app.when}`;
    const what = d.best ? `<span class="db-wide">${count}, </span>up to ${esc(d.best)}` : count;
    const slide = total > 1 ? ` role="group" aria-roledescription="slide" aria-label="${i + 1} of ${total}"` : "";
    return `<div class="db-face"${slide}><p class="db-msg">
      <span class="db-text"><img class="db-app" src="/assets/brands/${d.source}.webp" alt="" width="20" height="20"><span class="db-copy"><b>${app.name} ${app.program}</b> <span class="db-summary">${what}</span></span></span>
      <span class="db-count"><span class="db-label">Ends in</span> <span class="db-time" role="timer" aria-live="off" data-end="${d.end}"></span></span>
      <a class="db-cta" href="${esc(dealsHref)}">See deals</a>
    </p></div>`;
  }

  // ----- Countdown: digit cells; a changed digit drops in from above while the old one falls away.
  function clock(ms) {
    const t = Math.max(0, Math.floor(ms / 1000));
    const p = (n) => String(n).padStart(2, "0");
    return { d: Math.floor(t / 86400), hms: [p(Math.floor((t % 86400) / 3600)), p(Math.floor((t % 3600) / 60)), p(t % 60)] };
  }
  function spoken(ms) {
    const t = Math.max(0, Math.floor(ms / 60000));
    const d = Math.floor(t / 1440), h = Math.floor((t % 1440) / 60), m = t % 60;
    return `${d ? `${d} days ` : ""}${h} hours ${m} minutes`;
  }
  function setDigit(cell, ch) {
    const cur = cell.querySelector(".db-df:not(.is-out)");
    if (cur && cur.textContent === ch) return;
    const next = document.createElement("span");
    next.className = "db-df";
    next.textContent = ch;
    if (cur && !reduced.matches) {
      cur.classList.add("is-out");
      cur.addEventListener("animationend", () => cur.remove(), { once: true });
      next.classList.add("is-in");
    } else if (cur) cur.remove();
    cell.appendChild(next);
  }
  function renderTime(el, now) {
    const ms = +el.dataset.end - now;
    const c = clock(ms);
    const shape = `${c.d ? "d" + String(c.d).length : ""}`;
    if (el.dataset.shape !== shape || !el.firstChild) {
      el.dataset.shape = shape;
      const cells = (n) => Array.from({ length: n }, () => '<span class="db-digit"><span class="db-sizer" aria-hidden="true">0</span></span>').join("");
      el.innerHTML = (c.d ? `<span data-g="d">${cells(String(c.d).length)}</span><span class="db-day" aria-hidden="true">d</span>` : "")
        + `<span data-g="0">${cells(2)}</span><span class="db-sep" aria-hidden="true">:</span><span data-g="1">${cells(2)}</span><span class="db-sep" aria-hidden="true">:</span><span data-g="2">${cells(2)}</span>`;
    }
    for (const g of el.querySelectorAll("[data-g]")) {
      const v = g.dataset.g === "d" ? String(c.d) : c.hms[+g.dataset.g];
      g.querySelectorAll(".db-digit").forEach((cell, i) => setDigit(cell, v[i]));
    }
    el.setAttribute("aria-label", spoken(ms));
    return ms;
  }
  const liveNow = (now) => drops.filter((d) => d.start <= now && d.end > now && d.count > 0);
  const sig = (arr) => arr.map((d) => d.source + d.start).join();
  function tick() {
    clearTimeout(tickTimer);
    if (bar.hidden || bar.classList.contains("is-closing") || paused.away) return;
    const now = Date.now();
    if (sig(liveNow(now)) !== sig(list)) { build(now); return; }
    if (face) for (const el of face.querySelectorAll(".db-time")) renderTime(el, now);
    tickTimer = setTimeout(tick, 1000 - (now % 1000) + 8);
  }

  // ----- Faces and rotation
  function size() {
    if (face) viewport.style.height = face.offsetHeight + "px";
  }
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(size) : null;

  function show(i, animate) {
    const old = viewport.querySelector(".db-face:not(.is-out)");
    const tmp = document.createElement("div");
    tmp.innerHTML = list.length ? faceHTML(list[i], i, list.length) : fallback;
    const next = tmp.firstElementChild;
    if (old) {
      // Focus inside the old face moves to the new one, so keyboard users don't lose their place.
      const hadFocus = old.contains(document.activeElement);
      ro && ro.unobserve(old);
      old.inert = true;
      if (animate && !reduced.matches) {
        old.classList.add("is-out");
        old.addEventListener("animationend", () => old.remove(), { once: true });
      } else old.remove();
      if (animate) next.classList.add("is-in");
      viewport.appendChild(next);
      if (hadFocus) next.querySelector(".db-cta")?.focus({ preventScroll: true });
    } else viewport.appendChild(next);
    face = next;
    size();
    ro && ro.observe(next);
    tick();
  }

  const rotating = () => list.length > 1 && !reduced.matches;
  const running = () => !bar.hidden && !bar.classList.contains("is-closing") && rotating() && !paused.hover && !paused.focus && !paused.hidden && !paused.away;
  function stop() {
    clearTimeout(rotateTimer);
    rotateTimer = 0;
  }
  function schedule() {
    stop();
    viewport.setAttribute("aria-live", running() ? "off" : "polite");
    if (!running()) return;
    startedAt = Date.now();
    rotateTimer = setTimeout(() => {
      left = INTERVAL;
      index = (index + 1) % list.length;
      show(index, true);
      schedule();
    }, left);
  }
  function pause(reason, on) {
    if (paused[reason] === on) return;
    if (on && rotateTimer) left = Math.max(400, left - (Date.now() - startedAt));
    paused[reason] = on;
    schedule();
  }

  function build(now) {
    const next = liveNow(now);
    if (sig(next) === sig(list) && face) { tick(); return; }
    list = next;
    index = 0;
    left = INTERVAL;
    if (list.length > 1) bar.setAttribute("aria-roledescription", "carousel");
    else bar.removeAttribute("aria-roledescription");
    show(0, true);
    schedule();
  }

  bar.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") pause("hover", true); });
  bar.addEventListener("pointerleave", () => pause("hover", false));
  bar.addEventListener("focusin", () => pause("focus", true));
  bar.addEventListener("focusout", (e) => { if (!bar.contains(e.relatedTarget)) pause("focus", false); });
  document.addEventListener("visibilitychange", () => {
    pause("hidden", document.visibilityState === "hidden");
    if (document.visibilityState === "visible") tick();
  });

  // Scrolled out of sight, the bar stops its countdown and rotation (each tick rebuilds digits
  // and makes the page restyle), then catches up the moment it is back on screen.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      const away = !entries[entries.length - 1].isIntersecting;
      pause("away", away);
      if (away) clearTimeout(tickTimer);
      else if (face) tick();
    }).observe(bar);
  }

  fetch("/assets/deals-bar.json", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : null))
    .then((json) => {
      if (bar.hidden || bar.classList.contains("is-closing") || !json || !Array.isArray(json.drops)) return;
      drops = json.drops.filter((d) => APPS[d.source] && d.end > d.start);
      viewport.classList.add("is-js");
      face = viewport.querySelector(".db-face");
      ro && face && ro.observe(face);
      size();
      build(Date.now());
    })
    .catch(() => {});
})();
