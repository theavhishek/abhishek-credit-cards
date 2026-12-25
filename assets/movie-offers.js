/* /movie-offers: renders, filters, sorts and calculates over window.MOVIE_OFFERS.
 * The offer cards and bank tiles are baked into movie-offers.html by scripts/movie-offers/bake.mjs (pnpm build:movies),
 * so the page reads without JavaScript. In the browser this script adds the bank picker, "your booking" savings on
 * every card, filters, sorting, search, shareable URLs, promo-code copy and the Full terms sheet.
 * Logic lives in movie-offers-core.js. */
(function () {
  const C = typeof module !== "undefined" && module.exports ? require("./movie-offers-core.js") : window.MovieOffersCore;
  const { esc, inr, fmtDate } = C;
  const PLATFORM_ORDER = { bms: 0, district: 1, pvr: 2 };
  const byDefault = (data) => (a, b) =>
    data.issuers[a.issuer].name.localeCompare(data.issuers[b.issuer].name) || PLATFORM_ORDER[a.platform] - PLATFORM_ORDER[b.platform] || a.cards[0].localeCompare(b.cards[0]);
  const CARD_TYPE = { credit: "Credit card", debit: "Debit card", prepaid: "Prepaid card" };

  function logoHTML(iss) {
    if (iss.logo) return `<span class="mo-logo" aria-hidden="true"><img src="/assets/bank-logos/${iss.logo}" alt="" width="28" height="28" loading="lazy" decoding="async"></span>`;
    return `<span class="mo-logo mo-logo--text" aria-hidden="true">${esc(iss.name.charAt(0))}</span>`;
  }

  /** Official card image for the offer's first card (data.cardArt), or "". */
  function artHTML(o, data, cls) {
    const a = C.cardArt(o, data);
    if (!a) return "";
    const [w, h] = a.shape === "portrait" ? [202, 320] : [320, 202];
    return `<img class="${cls} ${cls}--${a.shape}" src="${esc(a.src)}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async">`;
  }

  /** Every figure in the terms, for the Full terms sheet. */
  function factsHTML(o) {
    const per = C.maxPerMonth(o);
    const facts = [
      ["Max off a booking", (o.kind === "percent" || o.kind === "cashback") && o.capTxn != null ? inr(o.capTxn) : null],
      ["Per free ticket", o.kind === "free" && o.capTicket != null ? `Up to ${inr(o.capTicket)}` : null],
      ["How often", C.usesText(o)],
      ["Monthly benefit", per != null && !(o.uses && o.uses.per === "month" && o.uses.count === 1 && per === C.maxPerBooking(o)) ? `Up to ${inr(per)}` : null],
      ["Minimum tickets", o.minTickets && `${o.minTickets} ${o.minTickets === 1 ? "ticket" : "tickets"}`],
      ["Minimum booking", o.minAmount && inr(o.minAmount)],
      ["Days", C.daysText(o.days)],
      ["Book on", C.daysText(o.bookDays)],
      ["Valid till", o.end && fmtDate(o.end)],
      ["Spend needed", o.spend && o.spend.text],
    ].filter(([, v]) => v != null && v !== "");
    if (!facts.length) return "";
    return `<dl class="mo-facts">${facts.map(([k, v]) => `<div${k === "Spend needed" ? ' class="mo-fact--wide"' : ""}><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
  }

  function sourceText(o, data) {
    if (o.source.label) return `in ${o.source.label}`;
    if (o.source.type === "platform") return `on ${data.platforms[o.platform].name}`;
    return `on ${data.issuers[o.issuer].name}’s site`;
  }

  // The "terms on X, opens in a new tab" note is a description of the link, kept out of the heading text.
  let descCount = 0;
  /** One offer as a ticket: who, what you save, the few conditions that decide it, and everything else under Full terms. */
  function itemHTML(o, data, today) {
    const descId = `mo-src-${++descCount}`;
    const iss = data.issuers[o.issuer];
    const p = data.platforms[o.platform];
    const st = C.effectiveStatus(o, today);
    const head = st === "listed" ? null : C.headline(o);
    const note = C.cardNote(o, st);
    const cats = (o.category || []).join() === "movies" ? "" : (o.category || []).map((c) => C.CATEGORIES[c]).join(", ");
    const type = [CARD_TYPE[o.cardType], o.network && C.NETWORKS[o.network]].filter(Boolean).join(", ");
    const flag = { listed: "Headline only", upcoming: "Upcoming" }[st] || (o.scope === "welcome" ? "Welcome gift" : "");
    const quick = st === "listed" ? "" : C.quickFacts(o, note).join(" · ");
    const more = [
      `<p class="mo-more-benefit">${esc(o.benefit)}</p>`,
      factsHTML(o),
      cats && `<p>For: ${esc(cats)}</p>`,
      o.terms && `<p>${esc(o.terms)}</p>`,
      o.conflict && `<p class="mo-conflict"><strong>Terms don’t agree:</strong> ${esc(o.conflict)}</p>`,
      o.bins && `<p class="mo-bins">Only cards whose number starts with ${o.bins.length === 1 ? "this BIN" : "one of these BINs"}: ${o.bins.map((b) => `<span class="mo-bin">${esc(b)}</span>`).join(" ")}</p>`,
      o.cinemas && `<p>Cinemas: ${esc(o.cinemas)}</p>`,
      o.channel && `<p>Booking: ${{ online: "online only", counter: "at the cinema counter only", both: "online or at the cinema counter" }[o.channel]}</p>`,
      o.start && `<p>Starts ${fmtDate(o.start)}</p>`,
      o.scope === "welcome" && "<p>One-time welcome gift for new cardholders.</p>",
      (o.reviews || []).map((s) => `<p><a href="/card-reviews/${esc(s)}">Read my review of this card</a></p>`).join(""),
      st === "listed" ? `<p>Only the headline is listed so far. Check the full terms ${esc(sourceText(o, data))} before you book.</p>`
        : `<p class="mo-more-src">Terms read ${esc(o.source.type === "app" ? `in the ${p.name} app` : sourceText(o, data))}.</p>`,
    ].filter(Boolean).join("");
    const warns = [
      ...(o.changes || []).map((c) => `<p class="mo-warn"><strong>From ${fmtDate(c.date)}:</strong> ${esc(c.text)}${c.url ? ` <a href="${esc(c.url)}">What’s changing</a>` : ""}</p>`),
      o.spend && `<p class="mo-warn mo-warn--clamp"><strong>Needs spend:</strong> ${esc(o.spend.text)}</p>`,
      o.conflict && `<p class="mo-warn">The terms don’t agree with each other. See Full terms.</p>`,
    ].filter(Boolean).join("");
    const till = st === "upcoming" ? `Starts ${fmtDate(o.start)}` : st === "listed" ? "Terms not checked" : o.end ? `Till ${fmtDate(o.end)}` : "No end date given";
    const attrs = { id: o.id, status: st, end: o.end, bins: o.bins && o.bins.join(" ") };
    return `<li class="mo-item" ${Object.entries(attrs).filter(([, v]) => v).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")}><article class="mo-offer">
<header class="mo-head">${logoHTML(iss)}<div class="mo-head-text"><h3 class="mo-card"><a class="mo-offer-link" href="${esc(o.source.url)}" target="_blank" rel="noopener noreferrer" aria-describedby="${descId}">${esc(o.cards.join(", "))}</a></h3><p class="mo-meta">${esc(iss.name)} · ${esc(type)}</p><span class="sr-only" id="${descId}">${esc(`Terms ${o.source.type === "app" ? `on ${p.name}` : sourceText(o, data)}`)}, opens in a new tab</span></div></header>
<div class="mo-main"><div class="mo-main-text"><p class="mo-type">${o.kind === "bogo" ? `${C.KINDS.bogo} · ` : ""}${esc(p.name)}${flag ? ` <span class="mo-flag mo-flag--${o.scope === "welcome" && st !== "listed" ? "welcome" : st}">${flag}</span>` : ""}</p>${head ? `<p class="mo-save mo-save--${o.kind}">${esc(head)}</p>` : ""}${note ? `<p class="${head ? "mo-note" : "mo-save mo-save--plain"}">${esc(note)}</p>` : ""}</div>${artHTML(o, data, "mo-art")}</div>
${quick ? `<p class="mo-quick">${esc(quick)}</p>` : ""}${warns}${o.code ? `<button type="button" class="mo-copy" data-code="${esc(o.code)}" aria-label="Copy promo code ${esc(o.code)}"><span class="mo-copy-k">Code</span> <code class="mo-code">${esc(o.code)}</code><span class="mo-copy-t">Copy</span></button>` : ""}
<footer class="mo-stub"><p class="mo-till">${esc(till)}</p><details class="mo-more"><summary>Full terms</summary><div class="mo-more-body">${more}</div></details></footer>
</article></li>`;
  }

  /** Baked lists. group "checked" = verified/app/upcoming, "listed" = headline only. Expired and needs-checking are left out.
   *  In the page's default order: the best offer from each bank first (C.spread), so every bank shows up early. */
  function listHTML(data, group, today = C.todayIST()) {
    const list = data.offers.filter((o) => {
      const st = C.effectiveStatus(o, today);
      if (!C.isShown(st)) return false;
      return group === "listed" ? st === "listed" : st !== "listed";
    });
    return C.spread(list, data, today).map((o) => itemHTML(o, data, today)).join("");
  }
  // Banks most readers carry a card from come first; the rest follow A to Z behind "All banks".
  const MAIN_BANKS = ["hdfc", "sbi", "icici", "axis", "kotak", "hsbc", "indusind", "idfc", "au", "yes", "rbl", "pnb"];
  function banksHTML(data, today = C.todayIST()) {
    const n = {};
    for (const o of data.offers) if (C.isShown(C.effectiveStatus(o, today))) n[o.issuer] = (n[o.issuer] || 0) + 1;
    const rest = Object.keys(data.issuers).filter((id) => !MAIN_BANKS.includes(id)).sort((a, b) => data.issuers[a].name.localeCompare(data.issuers[b].name));
    return [...MAIN_BANKS, ...rest].filter((id) => n[id]).map((id) => {
      const i = data.issuers[id];
      return `<button type="button" class="mo-bank${MAIN_BANKS.includes(id) ? "" : " mo-bank--more"}" data-bank="${esc(id)}" aria-pressed="false">${logoHTML(i)}<span class="mo-bank-name">${esc(i.name)}</span><span class="mo-bank-n">${n[id]} ${n[id] === 1 ? "offer" : "offers"}</span></button>`;
    }).join("");
  }

  /** Compact offer card for the homepage and card reviews (styles in movie-offers-embed.css). Links to the filtered offers page. */
  function miniHTML(o, data, today = C.todayIST()) {
    const iss = data.issuers[o.issuer];
    const st = C.effectiveStatus(o, today);
    const head = st === "listed" ? null : C.headline(o);
    const facts = st === "listed" ? ["Headline only, terms not checked yet"] : [(o.kind === "percent" || o.kind === "cashback") && o.capTxn != null && `Up to ${inr(o.capTxn)} a booking`, C.usesText(o), o.minAmount && `Min. booking ${inr(o.minAmount)}`, o.minTickets > 1 && `${o.minTickets} tickets min.`, o.spend && "Spend condition", o.end && `Till ${fmtDate(o.end)}`].filter(Boolean);
    const href = `/movie-offers?platform=${encodeURIComponent(o.platform)}&bank=${encodeURIComponent(o.issuer)}`;
    return `<li class="mox-item"${o.end ? ` data-end="${esc(o.end)}"` : ""}><a class="mox-card" href="${href}">
      <span class="mox-head">${logoHTML(iss).replace('class="mo-logo', 'class="mox-logo')}<span class="mox-name"><strong>${esc(iss.name)} ${esc(o.cards.join(", "))}</strong><span>${esc([data.platforms[o.platform].name, C.KINDS[o.kind], ...(o.category || []).filter((c) => c !== "movies").map((c) => C.CATEGORIES[c])].join(" · "))}</span></span></span>
      <span class="mox-save${head ? "" : " mox-save--plain"}">${esc(head || o.benefit)}</span>
      <span class="mox-facts">${facts.map(esc).join(" · ")}</span>
      ${o.code ? `<span class="mox-code">Code <code>${esc(o.code)}</code></span>` : ""}
    </a></li>`;
  }
  /** Homepage pick: per platform, the biggest checked instant movie offers with no spend condition, one per bank (2 each). */
  function homePicks(data, today = C.todayIST(), perPlatform = 2) {
    const seen = new Set();
    const pool = data.offers
      .filter((o) => ["verified", "app"].includes(C.effectiveStatus(o, today)) && ["bogo", "percent", "flat", "free"].includes(o.kind)
        && o.scope !== "welcome" && !o.spend && (o.category || []).includes("movies") && C.maxPerBooking(o) != null && !o.conflict && !C.endingSoon(o, today))
      .sort((a, b) => C.maxPerBooking(b) - C.maxPerBooking(a) || a.id.localeCompare(b.id));
    const picks = [];
    for (const p of Object.keys(data.platforms)) {
      let n = 0;
      for (const o of pool) {
        if (n === perPlatform) break;
        if (o.platform !== p || seen.has(o.issuer)) continue;
        seen.add(o.issuer); picks.push(o); n++;
      }
    }
    return picks;
  }
  const reviewOffers = (data, slug, today = C.todayIST()) =>
    data.offers.filter((o) => (o.reviews || []).includes(slug) && C.isShown(C.effectiveStatus(o, today))).sort(byDefault(data));

  if (typeof module !== "undefined" && module.exports) module.exports = { listHTML, banksHTML, itemHTML, miniHTML, homePicks, reviewOffers };
  if (typeof document === "undefined") return;

  /* ---------------- Browser ---------------- */
  const FILTERS = [
    // [url key, element id]
    ["q", "mo-q"], ["card", "mo-card"], ["net", "mo-network"], ["kind", "mo-type"], ["for", "mo-cat"], ["day", "mo-day"], ["book", "mo-channel"],
    ["one", "mo-one"], ["nospend", "mo-nospend"], ["checked", "mo-checked"], ["soon", "mo-soon"],
  ];
  const BANKS_KEY = "abhishek-movie-banks"; // the reader's own banks, kept in this browser only
  const PAGE = 18; // offers shown before "Show more" (same number as :nth-child in movie-offers.css)
  const STEP = 36;
  const SOON_DAYS = 14; // "6 days left" on the ticket
  const num = (v) => (v == null ? -1 : v);
  const cardAZ = (data) => { const k = (o) => `${data.issuers[o.issuer].name} ${o.cards[0]}`.toLowerCase(); return (a, b) => k(a).localeCompare(k(b)); };
  const SORTS = {
    default: null,
    discount: () => (a, b) => num(C.maxPerBooking(b)) - num(C.maxPerBooking(a)),
    month: () => (a, b) => num(C.maxPerMonth(b)) - num(C.maxPerMonth(a)),
    recent: () => (a, b) => (b.verified || "").localeCompare(a.verified || ""),
    ending: () => (a, b) => (a.end || "9999").localeCompare(b.end || "9999"),
    bank: (data) => byDefault(data),
    az: (data) => cardAZ(data),
  };

  function init() {
    const root = document.querySelector("[data-movie-offers]");
    if (!root) return;
    const data = window.MOVIE_OFFERS;
    document.documentElement.classList.add("mo-js");
    const today = C.todayIST();
    const $ = (id) => document.getElementById(id);
    const byId = new Map(data.offers.map((o) => [o.id, o]));
    const words = new Map();
    const wordsOf = (o) => words.get(o.id) || (words.set(o.id, C.searchWords(o, data)), words.get(o.id));

    const groups = [...root.querySelectorAll(".mo-group")].map((g) => ({
      el: g, listed: g.dataset.group === "listed", list: g.querySelector(".mo-list"), title: g.querySelector(".mo-group-title"),
      more: g.querySelector(".mo-show"), limit: 0, items: [], open: 0,
    }));
    const elOf = new Map();
    for (const g of groups) {
      for (let el of [...g.list.children]) {
        const o = byId.get(el.dataset.id);
        const st = o && C.effectiveStatus(o, today);
        // Offers drop off on the day after they end, and "Upcoming" ones open on their start date (Asia/Kolkata).
        if (!o || !C.isShown(st)) { el.remove(); continue; }
        if (st !== el.dataset.status) {
          const t = document.createElement("template");
          t.innerHTML = itemHTML(o, data, today);
          el.replaceWith(t.content.firstElementChild);
          el = g.list.querySelector(`[data-id="${o.id}"]`);
        }
        if (o.end && o.end <= C.addDays(today, SOON_DAYS)) {
          const left = Math.round((Date.parse(o.end) - Date.parse(today)) / 864e5);
          const till = el.querySelector(".mo-till");
          till.classList.add("is-soon");
          till.textContent = left === 0 ? "Last day today" : `Till ${fmtDate(o.end).replace(/ \d{4}$/, "")}, ${left} ${left === 1 ? "day" : "days"} left`;
        }
        elOf.set(o.id, el);
        g.items.push(o);
      }
    }

    const tabs = [...root.querySelectorAll(".mo-tab")];
    const bankBtns = [...root.querySelectorAll(".mo-bank")];
    const els = Object.fromEntries(FILTERS.map(([k, id]) => [k, $(id)]));
    const sortEl = $("mo-sort"), count = $("mo-count"), chips = $("mo-chips"), empty = $("mo-empty"), filterBtn = $("mo-more-btn"), panel = $("mo-more-panel"), binNote = $("mo-bin-note"), fit = $("mo-fit"), allBanks = $("mo-banks-all"), bankBox = $("mo-banks");
    const bk = { form: $("mo-booking"), price: $("mo-c-price"), tickets: $("mo-c-tickets"), date: $("mo-c-date"), go: $("mo-c-go"), clear: $("mo-c-clear") };
    let platform = "all";
    let banks = new Set();
    let booking = false; // true once the reader has entered a booking

    // Bank tiles count today's offers.
    for (const b of bankBtns) {
      const n = [...elOf.keys()].filter((id) => byId.get(id).issuer === b.dataset.bank).length;
      b.hidden = n === 0;
      b.querySelector(".mo-bank-n").textContent = `${n} ${n === 1 ? "offer" : "offers"}`;
    }
    const allBanksText = `All ${bankBtns.filter((b) => !b.hidden).length} banks`;
    allBanks.textContent = allBanksText;

    const val = (k) => (els[k].type === "checkbox" ? (els[k].checked ? "1" : "") : els[k].value.trim());
    const label = (k) => {
      const el = els[k];
      if (k === "q") return `“${el.value.trim()}”`;
      if (el.type === "checkbox") return el.closest("label").textContent.trim();
      return el.options[el.selectedIndex].text;
    };

    function matches(o) {
      const st = C.effectiveStatus(o, today);
      if (platform !== "all" && o.platform !== platform) return false;
      if (banks.size && !banks.has(o.issuer)) return false;
      if (val("card") && o.cardType !== val("card")) return false;
      if (val("net") && o.network !== val("net")) return false;
      const k = val("kind");
      if (k && (k === "later" ? !(o.kind === "cashback" || o.kind === "rewards") : o.kind !== k)) return false;
      if (val("for") && !(o.category || []).includes(val("for"))) return false;
      if (val("day") && o.days && !o.days.includes(Number(val("day")))) return false;
      if (val("book") && o.channel && o.channel !== "both" && o.channel !== val("book")) return false;
      if (val("one") && !(o.minTickets === 1 && o.kind !== "bogo")) return false;
      if (val("nospend") && o.spend) return false;
      if (val("checked") && st === "listed") return false;
      if (val("soon") && !C.endingSoon(o, today)) return false;
      const bin = C.binQuery(val("q"));
      if (bin) return C.binMatch(o.bins, bin);
      return C.queryTerms(val("q")).every((t) => wordsOf(o).includes(t));
    }

    /* ---------- Your booking ---------- */
    function readBooking() {
      const price = Number(bk.price.value), tickets = Math.round(Number(bk.tickets.value));
      if (!booking || !(price > 0) || !(tickets >= 1)) return null;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(bk.date.value) ? bk.date.value : "";
      const cat = val("for");
      return { price, tickets, platform: "", category: cat === "events" || cat === "activities" ? cat : "movies", date, today };
    }
    /** The strip on a card: what this offer does to the booking. */
    function yoursHTML(r) {
      if (!r) return "";
      const flag = r.conditions.find((c) => /BIN|No cap|need .* spend/.test(c));
      return `<div class="mo-yours"><p><span>${r.instant ? "You save" : "Paid back later"}</span><strong class="mo-yours-save">${inr(r.discount)}</strong></p><p><span>You pay</span><strong>${inr(r.payable)}</strong></p>${flag ? `<p class="mo-yours-if">${esc(flag)}</p>` : ""}</div>`;
    }
    const results = new Map(); // offer id -> evaluate() result for the current booking

    function applyNow({ write = true, keep = false } = {}) {
      const b = readBooking();
      results.clear();
      let total = 0, notFitting = 0;
      const narrowed = banks.size > 0 || FILTERS.some(([k]) => val(k));
      for (const g of groups) {
        let list = g.items.filter(matches);
        if (b && !g.listed) {
          list = list.filter((o) => {
            const r = C.evaluate(o, b);
            if (r && !r.eligible) notFitting++;
            if (!r || !r.eligible || !(r.discount > 0)) return false;
            results.set(o.id, r);
            return true;
          });
        }
        const by = SORTS[sortEl.value];
        if (by) { const f = by(data), az = cardAZ(data); list = [...list].sort((x, y) => f(x, y) || az(x, y)); }
        else if (b && !g.listed) {
          // Biggest instant saving first; ties keep the default order, so one bank doesn't fill the page.
          const res = (o) => results.get(o.id);
          list = C.spread(list, data, today).sort((x, y) => res(y).instant - res(x).instant || res(y).discount - res(x).discount || res(x).conditional - res(y).conditional);
        } else list = C.spread(list, data, today);

        if (!keep) g.limit = g.listed ? (narrowed && !b ? PAGE : 0) : PAGE;
        const shown = new Set(list.slice(0, g.limit).map((o) => o.id));
        const frag = document.createDocumentFragment();
        for (const o of list) frag.append(elOf.get(o.id));
        for (const o of g.items) {
          const el = elOf.get(o.id);
          el.hidden = !shown.has(o.id);
          el.querySelector(".mo-yours")?.remove();
          const r = results.get(o.id);
          if (r) el.querySelector(".mo-stub").insertAdjacentHTML("beforebegin", yoursHTML(r));
          el.firstElementChild.classList.toggle("has-booking", !!r);
        }
        g.list.prepend(frag);
        g.el.hidden = list.length === 0;
        const left = list.length - Math.min(g.limit, list.length);
        g.more.hidden = left === 0;
        g.more.textContent = g.limit === 0 ? `Show ${left === 1 ? "this offer" : `these ${left} offers`}` : `Show ${Math.min(STEP, left)} more`;
        g.list.hidden = g.limit === 0;
        const n = list.length, word = n === 1 ? "offer" : "offers";
        g.title.textContent = g.listed ? `${n} more ${word}, terms not checked yet` : b ? `${n} ${word} ${n === 1 ? "fits" : "fit"} your booking` : `${n} ${word}`;
        total += n;
      }
      count.textContent = `${total} ${total === 1 ? "offer" : "offers"} shown`;
      empty.hidden = groups.some((g) => !g.el.hidden);
      fit.hidden = !b;
      if (b) {
        const when = b.date ? ` on ${fmtDate(b.date)}` : "";
        fit.textContent = `${b.tickets} ${b.tickets === 1 ? "ticket" : "tickets"} at ${inr(b.price)}${when} comes to ${inr(b.price * b.tickets)} before fees and taxes.${notFitting ? ` ${notFitting} more ${notFitting === 1 ? "offer doesn’t" : "offers don’t"} fit: too few tickets, the wrong day or under the minimum booking.` : ""} Savings assume you’ve met any spend condition and still have uses left.`;
      }
      const bin = C.binQuery(val("q"));
      binNote.hidden = !bin;
      if (bin) {
        const partial = groups.flatMap((g) => g.items).filter((o) => !elOf.get(o.id).hidden && !C.binExact(o.bins, bin)).length;
        binNote.textContent = (C.binTooLong(val("q")) ? "Only the first 6 to 9 digits are needed, so there’s no need to type your full card number. " : "")
          + "Showing offers whose terms list this BIN. "
          + (partial ? `${partial === 1 ? "One of these lists" : `${partial} of these list`} a longer BIN than you typed, so check the full BIN under Full terms. ` : "")
          + "Most offers don’t list BINs and work on every card of that variant, so search by card name too. Card digits stay on this page and never go into the link.";
      }
      bk.clear.hidden = !booking;
      sortEl.options[0].text = b ? "Biggest saving for you" : "Best from each bank";
      renderChips();
      document.documentElement.classList.add("mo-ready");
      if (write) writeURL();
    }
    const apply = applyNow;

    function renderChips() {
      const active = FILTERS.filter(([k]) => val(k)).map(([k]) => [k, label(k)]);
      const picked = [...banks].map((id) => [`bank:${id}`, data.issuers[id].name]);
      const all = [...picked, ...active];
      const inPanel = FILTERS.filter(([k]) => k !== "q" && val(k)).length;
      filterBtn.querySelector(".mo-more-n").textContent = inPanel || "";
      chips.hidden = !all.length;
      chips.innerHTML = all.map(([k, text]) => `<button type="button" class="mo-chip" data-clear="${esc(k)}"><span>${esc(text)}</span><span class="sr-only"> (remove)</span><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`).join("")
        + (all.length > 1 ? `<button type="button" class="mo-chip mo-chip--all" data-clear="*">Clear all</button>` : "");
    }

    function setBanks(next, { save = true } = {}) {
      banks = new Set([...next].filter((id) => bankBtns.some((b) => b.dataset.bank === id && !b.hidden)));
      bankBtns.forEach((b) => b.setAttribute("aria-pressed", String(banks.has(b.dataset.bank))));
      if (save) try { banks.size ? localStorage.setItem(BANKS_KEY, [...banks].join(",")) : localStorage.removeItem(BANKS_KEY); } catch { /* storage off */ }
    }
    function openBanks(open) {
      bankBox.classList.toggle("is-open", open);
      allBanks.setAttribute("aria-expanded", String(open));
      allBanks.textContent = open ? "Fewer banks" : allBanksText;
    }
    function setPlatform(p) {
      platform = p;
      tabs.forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.platform === p)));
    }
    function clear(k) {
      if (k === "*") { setPlatform("all"); setBanks([]); sortEl.value = "default"; setBooking(false); }
      if (k.startsWith("bank:")) setBanks([...banks].filter((id) => id !== k.slice(5)));
      for (const [key] of FILTERS) if (k === "*" || k === key) {
        const el = els[key];
        if (el.type === "checkbox") el.checked = false; else el.value = "";
      }
      apply();
    }
    function setBooking(on) {
      booking = on;
      if (on && val("for") === "fnb") els.for.value = ""; // ticket maths doesn't apply to food offers
      if (!on) { bk.price.value = "250"; bk.tickets.value = "2"; bk.date.value = ""; }
    }

    function writeURL() {
      const u = new URLSearchParams();
      if (platform !== "all") u.set("platform", platform);
      if (banks.size) u.set("bank", [...banks].join(","));
      for (const [k] of FILTERS) if (val(k)) if (!(k === "q" && C.binQuery(val(k)))) u.set(k, val(k));
      const b = readBooking();
      if (b) { u.set("price", b.price); u.set("tickets", b.tickets); if (b.date) u.set("date", b.date); }
      if (sortEl.value !== "default") u.set("sort", sortEl.value);
      const qs = u.toString().replace(/%2C/g, ",");
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    }
    function readURL() {
      const u = new URLSearchParams(location.search);
      const p = u.get("platform");
      if (p && data.platforms[p]) setPlatform(p);
      const known = ["platform", "bank", "price", "tickets", "date", "sort", ...FILTERS.map(([k]) => k)].some((k) => u.has(k));
      if (u.get("bank")) setBanks(u.get("bank").split(","), { save: false });
      else if (!known) try { setBanks((localStorage.getItem(BANKS_KEY) || "").split(","), { save: false }); } catch { /* storage off */ }
      for (const [k] of FILTERS) {
        const v = u.get(k);
        if (v == null) continue;
        const el = els[k];
        if (el.type === "checkbox") el.checked = v === "1";
        else if (el.tagName === "SELECT") { if ([...el.options].some((o) => o.value === v)) el.value = v; }
        else el.value = v.slice(0, 80);
      }
      const price = Number(u.get("price")), tickets = Number(u.get("tickets"));
      if (price > 0 && price <= 100000 && Number.isInteger(tickets) && tickets >= 1 && tickets <= 20) {
        setBooking(true);
        bk.price.value = price; bk.tickets.value = tickets;
        if (/^\d{4}-\d{2}-\d{2}$/.test(u.get("date") || "") && u.get("date") >= today) bk.date.value = u.get("date");
      }
      const s = u.get("sort");
      if (s && s in SORTS) sortEl.value = s;
    }
    function togglePanel(open) {
      panel.hidden = !open;
      filterBtn.setAttribute("aria-expanded", String(open));
    }

    tabs.forEach((t) => t.addEventListener("click", () => { setPlatform(t.dataset.platform); apply(); }));
    bankBox.addEventListener("click", (e) => {
      const b = e.target.closest(".mo-bank");
      if (!b) return;
      const next = new Set(banks);
      if (!next.delete(b.dataset.bank)) next.add(b.dataset.bank);
      setBanks(next);
      apply();
    });
    allBanks.addEventListener("click", () => openBanks(!bankBox.classList.contains("is-open")));
    let typing;
    els.q.addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(apply, 120); });
    for (const [k] of FILTERS) if (k !== "q") els[k].addEventListener("change", () => { if (k === "for" && val("for") === "fnb") setBooking(false); apply(); });
    sortEl.addEventListener("change", () => apply());
    filterBtn.addEventListener("click", () => togglePanel(panel.hidden));
    chips.addEventListener("click", (e) => { const b = e.target.closest("[data-clear]"); if (b) clear(b.dataset.clear); });
    $("mo-reset")?.addEventListener("click", () => clear("*"));
    for (const g of groups) g.more.addEventListener("click", () => {
      const from = g.limit;
      g.limit += from ? STEP : PAGE;
      applyNow({ write: false, keep: true });
      // Keyboard and screen-reader users carry on from the first new offer.
      g.list.querySelectorAll(".mo-item:not([hidden]) .mo-offer-link")[from]?.focus({ preventScroll: true });
    });

    bk.date.min = today;
    bk.form.addEventListener("input", () => { setBooking(true); clearTimeout(typing); typing = setTimeout(apply, 120); });
    bk.form.addEventListener("click", (e) => {
      const s = e.target.closest("[data-step]");
      if (!s) return;
      bk.tickets.value = Math.min(20, Math.max(1, (Math.round(Number(bk.tickets.value)) || 1) + Number(s.dataset.step)));
      setBooking(true);
      apply();
    });
    bk.form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!bk.form.reportValidity()) return;
      setBooking(true);
      apply();
      $("mo-results").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
    bk.clear.addEventListener("click", () => { setBooking(false); apply(); bk.price.focus({ preventScroll: true }); });

    /* ---------- Copy a promo code (cards and sheet) ---------- */
    document.addEventListener("click", async (e) => {
      const b = e.target.closest(".mo-copy");
      if (!b) return;
      const t = b.querySelector(".mo-copy-t");
      try {
        await navigator.clipboard.writeText(b.dataset.code);
        t.textContent = "Copied";
        b.classList.add("is-done");
        setTimeout(() => { t.textContent = "Copy"; b.classList.remove("is-done"); }, 1600);
      } catch { t.textContent = "Couldn’t copy"; }
    });

    /* ---------- Full terms: the card's own details, opened as a sheet so the grid stays put ---------- */
    const sheet = $("mo-sheet");
    if (sheet?.showModal) {
      root.addEventListener("click", (e) => {
        const s = e.target.closest(".mo-more > summary");
        if (!s) return;
        e.preventDefault();
        const el = s.closest(".mo-item"), o = byId.get(el.dataset.id), p = data.platforms[o.platform], iss = data.issuers[o.issuer];
        const r = results.get(o.id), head = el.dataset.status === "listed" ? null : C.headline(o);
        const code = el.querySelector(".mo-copy");
        // Spend, usage and booking channel are already listed below in the terms.
        const ifs = r ? r.conditions.filter((c) => !/^Needs spend|^Online bookings|^At the cinema counter/.test(c) && c !== C.usesText(o)) : [];
        sheet.querySelector(".mo-sheet-body").innerHTML = `<header class="mo-sheet-head">${logoHTML(iss)}<div><h2 id="mo-sheet-title">${esc(o.cards.join(", "))}</h2><p class="mo-meta">${esc(el.querySelector(".mo-meta").textContent)} · ${esc(p.name)}</p></div></header>
          <div class="mo-main"><div class="mo-main-text"><p class="mo-type">${esc(C.KINDS[o.kind])}</p>${head ? `<p class="mo-save mo-save--${o.kind}">${esc(head)}</p>` : ""}</div>${artHTML(o, data, "mo-art")}</div>
          ${r ? `<div class="mo-sheet-yours">${yoursHTML(r)}${ifs.length ? `<p>${ifs.map(esc).join(" · ")}</p>` : ""}</div>` : ""}
          ${code ? code.outerHTML : ""}
          <div class="mo-more-body">${el.querySelector(".mo-more-body").innerHTML}</div>`;
        const go = sheet.querySelector(".mo-sheet-go");
        go.href = o.source.url;
        go.textContent = o.source.type === "bank" || o.source.type === "notice" ? "Open the bank’s terms" : `Open ${p.name}`;
        sheet.showModal();
        sheet.querySelector(".mo-sheet-scroll").scrollTop = 0;
      });
      sheet.addEventListener("click", (e) => { if (e.target === sheet || e.target.closest(".mo-sheet-x")) sheet.close(); });
    }

    readURL();
    applyNow({ write: false });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
