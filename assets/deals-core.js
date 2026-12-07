/* /deals logic shared by the page, the build script and the tests: Indian times, deal labels,
 * live / upcoming / ended status, the page and homepage markup, and data validation.
 * No DOM access in this file. Data: assets/deals-data.js (window.DAILY_DEALS). */
(function (root) {
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const IST = 330 * 60e3; // India is UTC+5:30 all year.
  const SOURCES = {
    cred: { name: "CRED", program: "Deal of the Day", seen: "Seen on CRED", kind: "off" },
    slice: { name: "slice", program: "Spark", seen: "Seen on slice Spark", kind: "cashback" },
  };
  // Brand logos already on the site (128px PNGs made for the deals email).
  const LOGOS = new Set(["amazon", "amazon-pay", "bigbasket", "cinepolis", "cred", "decathlon", "dominos", "flipkart", "goibibo", "pantaloons", "starbucks", "tata-cliq", "uber", "urban-company", "yatra", "zomato"]);

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  const pct = (n) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(2))) + "%";
  const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
  const isTime = (s) => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  const slug = (s) => String(s).toLowerCase().replace(/&/g, "and").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  /** "2026-12-07" + "18:30" (India) → epoch ms. */
  function istMs(date, time = "00:00") {
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    return Date.UTC(y, m - 1, d, hh, mm) - IST;
  }
  /** A time field: "HH:MM" on the drop's date, or "YYYY-MM-DD HH:MM". Returns { date, time } or null. */
  function parseWhen(v, date) {
    if (typeof v !== "string") return null;
    const t = v.trim();
    if (isTime(t)) return { date, time: t };
    const m = t.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})$/);
    return m && isDate(m[1]) && isTime(m[2]) ? { date: m[1], time: m[2] } : null;
  }
  /** Parts of an epoch in India time. */
  function istParts(ms) {
    const d = new Date(ms + IST);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes() };
  }
  const todayIST = (now = Date.now()) => { const p = istParts(now); return `${p.y}-${String(p.m + 1).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`; };
  const fmtDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
  const fmtDay = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]}`; };
  function fmtTime(ms) {
    const p = istParts(ms);
    if (p.h === 23 && p.min === 59) return "midnight";
    const h = p.h % 12 || 12;
    return `${h}${p.min ? ":" + String(p.min).padStart(2, "0") : ""} ${p.h < 12 ? "AM" : "PM"}`;
  }
  /** "5h 12m", "48m", "2 days". */
  function fmtLeft(ms) {
    const min = Math.max(1, Math.ceil(ms / 60e3));
    if (min < 60) return `${min}m`;
    const h = Math.floor(min / 60);
    if (h < 48) return `${h}h${min % 60 ? " " + (min % 60) + "m" : ""}`;
    return `${Math.round(h / 24)} days`;
  }

  /** Start and end (epoch ms) of a drop: from its date at 00:00 to 23:59 India time unless set. */
  function dropWindow(drop) {
    const s = parseWhen(drop.starts, drop.date) || { date: drop.date, time: "00:00" };
    const e = parseWhen(drop.ends, drop.date) || { date: drop.date, time: "23:59" };
    return { start: istMs(s.date, s.time), end: istMs(e.date, e.time) + (e.time === "23:59" ? 59e3 : 0) };
  }
  /** A single deal's end: its own `ends`, else the drop's. */
  function dealEnd(deal, drop) {
    const e = parseWhen(deal.ends, drop.date);
    return e ? istMs(e.date, e.time) + (e.time === "23:59" ? 59e3 : 0) : dropWindow(drop).end;
  }
  /** "upcoming" | "live" | "ended" at `now`. */
  function dropStatus(drop, now) {
    const { start } = dropWindow(drop);
    if (now < start) return "upcoming";
    return drop.deals.some((x) => !x.soldOut && dealEnd(x, drop) > now) ? "live" : "ended";
  }
  const dealLive = (deal, drop, now) => !deal.soldOut && dealEnd(deal, drop) > now;
  const dropId = (drop) => drop.id || `${drop.source}-${drop.date}`;
  const logoSlug = (deal) => deal.logo || slug(deal.brand);

  /** Big figure ("29% off", "₹100 cashback", or the deal's own text) and the line under it. */
  function dealHeadline(deal, drop) {
    const kind = deal.kind || SOURCES[drop.source].kind;
    const word = kind === "cashback" ? "cashback" : "off";
    if (deal.discount != null) return `${pct(deal.discount)} ${word}`;
    if (deal.flat != null) return `${inr(deal.flat)} ${word}`;
    return deal.text;
  }
  function dealDetail(deal) {
    return [
      deal.value != null && `on a ${inr(deal.value)} gift card`,
      deal.cap != null && `up to ${inr(deal.cap)}`,
      deal.min != null && `on ${inr(deal.min)} or more`,
      deal.note,
    ].filter(Boolean).join(" · ");
  }

  // ---------- Markup ----------
  const SOURCE_ICON = {
    cred: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v5.5c0 4.5 3.2 8.3 7.5 9.5 4.3-1.2 7.5-5 7.5-9.5V6z"/></svg>',
    slice: '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>',
  };
  function logoHTML(deal, size = 40) {
    const s = logoSlug(deal);
    if (LOGOS.has(s)) return `<img class="dl-logo" src="/assets/email/brands/${s}.png" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`;
    return `<span class="dl-logo dl-logo--text" aria-hidden="true">${esc(deal.brand.charAt(0).toUpperCase())}</span>`;
  }
  function timeHTML(drop, status, now) {
    const { start, end } = dropWindow(drop);
    if (status === "upcoming") return `<span class="dl-when dl-when--soon" data-dl-start="${start}">Starts ${istParts(start).d === istParts(now).d ? "at" : fmtDay(todayIST(start)) + ","} ${fmtTime(start)}</span>`;
    return `<span class="dl-when" data-dl-end="${end}">Ends in <b>${fmtLeft(end - now)}</b><span class="dl-when-at"> · ${fmtTime(end) === "midnight" ? "at midnight" : "at " + fmtTime(end)}</span></span>`;
  }
  function dealHTML(deal, drop, now) {
    const live = dealLive(deal, drop, now);
    const end = dealEnd(deal, drop);
    const own = deal.ends && end !== dropWindow(drop).end;
    const flag = deal.soldOut ? '<span class="dl-flag">Sold out</span>' : !live ? '<span class="dl-flag">Ended</span>' : own ? `<span class="dl-flag dl-flag--soon">Till ${fmtTime(end)}</span>` : "";
    const detail = dealDetail(deal);
    return `<li class="dl-deal${live ? "" : " is-over"}" data-dl-deal-end="${end}">
          ${logoHTML(deal)}
          <span class="dl-deal-copy"><span class="dl-brand">${esc(deal.brand)}</span>${flag}
          <span class="dl-figure">${esc(dealHeadline(deal, drop))}</span>${detail ? `<span class="dl-detail">${esc(detail)}</span>` : ""}</span>
        </li>`;
  }
  /** One live or upcoming drop as a card. */
  function dropHTML(drop, now) {
    const src = SOURCES[drop.source];
    const status = dropStatus(drop, now);
    const n = drop.deals.length;
    return `<article class="dl-drop" data-source="${drop.source}" data-status="${status}" id="${esc(dropId(drop))}" aria-labelledby="${esc(dropId(drop))}-t">
      <header class="dl-drop-head">
        <span class="dl-src dl-src--${drop.source}">${SOURCE_ICON[drop.source]}${esc(src.seen)}</span>
        ${timeHTML(drop, status, now)}
      </header>
      <h3 class="dl-drop-title" id="${esc(dropId(drop))}-t">${esc(drop.title || `${src.name} ${src.program}`)} <span class="dl-drop-date"><time datetime="${drop.date}">${fmtDate(drop.date)}</time> · ${n} ${n === 1 ? "deal" : "deals"}</span></h3>
      ${drop.note ? `<p class="dl-drop-note">${esc(drop.note)}</p>` : ""}
      <ul class="dl-deals">
        ${drop.deals.map((d) => dealHTML(d, drop, now)).join("")}
      </ul>
    </article>`;
  }
  const sortLive = (a, b) => dropWindow(a).start - dropWindow(b).start || dropWindow(a).end - dropWindow(b).end || a.source.localeCompare(b.source);
  const sortPast = (a, b) => b.date.localeCompare(a.date) || dropWindow(b).end - dropWindow(a).end || a.source.localeCompare(b.source);

  function liveDrops(data, now) {
    return data.drops.filter((d) => dropStatus(d, now) !== "ended").sort(sortLive);
  }
  function pastDrops(data, now) {
    return data.drops.filter((d) => dropStatus(d, now) === "ended").sort(sortPast);
  }

  function liveHTML(data, now) {
    const list = liveDrops(data, now);
    if (!list.length) return emptyHTML(data, now);
    return list.map((d) => dropHTML(d, now)).join("\n    ");
  }
  function emptyHTML(data, now) {
    const last = pastDrops(data, now)[0];
    return `<div class="dl-empty">
      <p class="dl-empty-title">No live deals right now.</p>
      <p class="dl-empty-text">CRED Deal of the Day and slice Spark deals show up here on the day they go live, and move to past deals once they end.${last ? ` The last one was on <time datetime="${last.date}">${fmtDate(last.date)}</time>.` : ""}</p>
    </div>`;
  }

  /** Ended drops, newest first, grouped by month. The newest month is open. */
  function archiveHTML(data, now) {
    const list = pastDrops(data, now);
    if (!list.length) return `<p class="dl-past-empty">Nothing here yet. Deals land here once they end.</p>`;
    const months = new Map();
    for (const d of list) {
      const k = d.date.slice(0, 7);
      if (!months.has(k)) months.set(k, []);
      months.get(k).push(d);
    }
    return [...months].map(([k, drops], i) => {
      const [y, m] = k.split("-").map(Number);
      const count = drops.reduce((n, d) => n + d.deals.length, 0);
      return `<details class="dl-month"${i === 0 ? " open" : ""}>
      <summary><span>${MONTHS_LONG[m - 1]} ${y}</span><span class="dl-month-count">${count} ${count === 1 ? "deal" : "deals"}</span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></summary>
      <ol class="dl-past">
        ${drops.map((d) => `<li class="dl-past-row" data-source="${d.source}">
          <span class="dl-past-when"><time datetime="${d.date}">${fmtDay(d.date)}</time><span class="dl-src dl-src--${d.source} dl-src--sm">${esc(SOURCES[d.source].name)}</span></span>
          <ul class="dl-past-deals">${d.deals.map((x) => `<li><span>${esc(x.brand)}</span> ${esc(dealHeadline(x, d))}${x.value != null ? ` <span class="dl-past-sub">on ${inr(x.value)}</span>` : x.cap != null ? ` <span class="dl-past-sub">up to ${inr(x.cap)}</span>` : ""}</li>`).join("")}</ul>
        </li>`).join("\n        ")}
      </ol>
    </details>`;
    }).join("\n    ");
  }

  /** Filter tab counts: live and upcoming drops per source. */
  function counts(data, now) {
    const live = liveDrops(data, now);
    return { all: live.length, cred: live.filter((d) => d.source === "cred").length, slice: live.filter((d) => d.source === "slice").length };
  }

  /** Homepage bento tile visual: up to 4 live deals as coupons, newest drop first. */
  function homeHTML(data, now) {
    const picks = [];
    for (const drop of liveDrops(data, now).filter((d) => dropStatus(d, now) === "live")) {
      for (const deal of drop.deals) if (dealLive(deal, drop, now)) picks.push({ deal, drop });
    }
    picks.sort((a, b) => (b.deal.discount || 0) - (a.deal.discount || 0));
    return picks.slice(0, 4).map(({ deal, drop }) => `<li class="bt-coupon" data-end="${dealEnd(deal, drop)}">${logoHTML(deal, 32)}<span class="bt-coupon-name"><b>${esc(deal.brand)}</b><span>${drop.source === "slice" ? "slice Spark" : "CRED"}</span></span><span class="bt-coupon-fig">${esc(dealHeadline(deal, drop))}</span></li>`).join("");
  }

  // ---------- Validation ----------
  function validate(data) {
    const errors = [];
    const warnings = [];
    if (!data || !Array.isArray(data.drops)) return { errors: ["window.DAILY_DEALS.drops must be an array"], warnings };
    if (!isDate(data.updated)) errors.push("updated must be a YYYY-MM-DD date");
    const ids = new Set();
    data.drops.forEach((drop, i) => {
      const at = `drops[${i}]${drop && drop.source && drop.date ? ` (${drop.source} ${drop.date})` : ""}`;
      if (!drop || typeof drop !== "object") return errors.push(`${at}: not an object`);
      if (!SOURCES[drop.source]) errors.push(`${at}: source must be "cred" or "slice"`);
      if (!isDate(drop.date)) errors.push(`${at}: date must be YYYY-MM-DD`);
      for (const k of ["starts", "ends"]) if (drop[k] != null && !parseWhen(drop[k], drop.date)) errors.push(`${at}: ${k} must be "HH:MM" or "YYYY-MM-DD HH:MM" (India time)`);
      if (!Array.isArray(drop.deals) || !drop.deals.length) errors.push(`${at}: needs at least one deal`);
      if (!SOURCES[drop.source] || !isDate(drop.date) || !Array.isArray(drop.deals)) return;
      const id = dropId(drop);
      if (ids.has(id)) errors.push(`${at}: two drops share the id "${id}" (add an id to one)`);
      ids.add(id);
      const w = dropWindow(drop);
      if (w.end <= w.start) errors.push(`${at}: ends before it starts`);
      for (const k of ["title", "note"]) if (drop[k] != null && typeof drop[k] !== "string") errors.push(`${at}: ${k} must be text`);
      drop.deals.forEach((deal, j) => {
        const dat = `${at} deal ${j + 1}${deal && deal.brand ? ` (${deal.brand})` : ""}`;
        if (!deal || typeof deal.brand !== "string" || !deal.brand.trim()) return errors.push(`${dat}: brand is required`);
        const figures = ["discount", "flat", "text"].filter((k) => deal[k] != null);
        if (figures.length !== 1) errors.push(`${dat}: give exactly one of discount (%), flat (₹) or text`);
        if (deal.discount != null && !(typeof deal.discount === "number" && deal.discount > 0 && deal.discount <= 100)) errors.push(`${dat}: discount must be a number from 0 to 100`);
        for (const k of ["flat", "value", "cap", "min"]) if (deal[k] != null && !(typeof deal[k] === "number" && deal[k] > 0)) errors.push(`${dat}: ${k} must be a positive number of rupees`);
        if (deal.kind != null && deal.kind !== "off" && deal.kind !== "cashback") errors.push(`${dat}: kind must be "off" or "cashback"`);
        if (deal.ends != null && !parseWhen(deal.ends, drop.date)) errors.push(`${dat}: ends must be "HH:MM" or "YYYY-MM-DD HH:MM"`);
        if (deal.logo != null && !LOGOS.has(deal.logo)) warnings.push(`${dat}: no logo "${deal.logo}" in assets/email/brands/, a letter tile shows instead`);
      });
    });
    return { errors, warnings };
  }

  const api = {
    SOURCES, LOGOS, esc, inr, istMs, istParts, todayIST, fmtDate, fmtDay, fmtTime, fmtLeft, parseWhen,
    dropWindow, dealEnd, dropStatus, dealLive, dropId, dealHeadline, dealDetail,
    liveDrops, pastDrops, liveHTML, archiveHTML, dropHTML, emptyHTML, counts, homeHTML, validate,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DealsCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
