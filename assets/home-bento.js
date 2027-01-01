/* Homepage "What's new" bento, in the card language of Bento 03 from Blank by Craftwork
   (Copyright (c) 2026 Craftwork. Craftwork License, use in your projects, no resale:
   https://craftwork.design/license#components. Source: https://github.com/craftwork-design/blank-new).
   Rebuilt without React: each card's picture is a UI fragment filled with live site data.
   Every visual is decorative (aria-hidden); each card's link text carries the content. */
(() => {
  const root = document.querySelector(".hm-bento");
  if (!root) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const LABELS = { devaluation: "Devaluation", revaluation: "Revaluation", launch: "Card launch", cashback: "Cashback deal", "spend-offer": "Spend-based offer", announcement: "Announcement" };
  const ICON = {
    chevron: '<path d="m6 9 6 6 6-6"/>',
    dots: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
    settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    phone: '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    up: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  };
  const icon = (name, cls = "") => `<svg class="bt-ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));

  /* Pause every loop while the section is off screen. */
  let visible = false;
  const onShow = [];
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    root.classList.toggle("is-live", visible);
    if (visible) onShow.splice(0).forEach((fn) => fn());
  }, { rootMargin: "120px 0px" }).observe(root);
  const whenLive = () => new Promise((r) => (visible && !document.hidden ? r() : onShow.push(r)));
  document.addEventListener("visibilitychange", () => { if (!document.hidden && visible) onShow.splice(0).forEach((fn) => fn()); });

  /* Run once when half of the element is on screen (the component's useInView({ once, amount: 0.5 })). */
  const inView = (el, fn, amount = 0.5) => {
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold: amount });
    io.observe(el);
  };

  /* 1. Card reviews checklist, built from the hidden "Latest reviews" row so it stays in sync with the reviews build.
     Five rows at a time; after the newest five tick, every other review rolls in at the bottom, ticks and lifts,
     so the card works through all the reviews and starts again. */
  const checks = root.querySelector("[data-bt-checks]");
  const allReviews = [...document.querySelectorAll("#hm-reviews .hm-review")].map((a) => {
    const img = a.querySelector(".hm-review-media img");
    return { title: ((a.querySelector(".hm-review-title") || {}).textContent || "").trim(), src: img ? img.getAttribute("src") : "" };
  }).filter((r) => r.title);
  if (checks && allReviews.length) {
    const SHOW = Math.min(5, allReviews.length);
    const CASCADE = [12, -12, 28, 0, 20, -4];
    const box = '<span class="bt-box"><svg viewBox="0 0 16 16" fill="none"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" pathLength="1" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    const make = (r) => {
      const el = document.createElement("span");
      el.className = "bt-check";
      el.style.marginLeft = `${CASCADE[made++ % CASCADE.length]}px`; // each row keeps its own indent as it moves up
      el.innerHTML = `${box}${r.src ? `<img src="${esc(r.src)}" alt="" width="64" height="38" loading="lazy" decoding="async">` : ""}<span>${esc(r.title)}</span>`;
      return el;
    };
    let made = 0;
    // Newest five, oldest of them on top, so the newest ticks last.
    allReviews.slice(0, SHOW).reverse().forEach((r, k) => { const el = make(r); el.style.setProperty("--d", `${k * 60}ms`); checks.appendChild(el); });
    let next = SHOW % allReviews.length;
    const roll = async () => {
      const rows = [...checks.children];
      const gone = rows[0];
      gone.style.opacity = "0";
      gone.style.translate = "0 -12px";
      await wait(320);
      const before = new Map(rows.map((el) => [el, el.getBoundingClientRect().top]));
      const fresh = make(allReviews[next]);
      next = (next + 1) % allReviews.length;
      gone.remove();
      checks.appendChild(fresh);
      rows.slice(1).forEach((el) => {
        el.classList.remove("is-current");
        const dy = before.get(el) - el.getBoundingClientRect().top;
        el.style.transition = "none";
        el.style.translate = `0 ${dy}px`;
      });
      fresh.style.transition = "none";
      fresh.style.opacity = "0";
      fresh.style.translate = "0 16px";
      requestAnimationFrame(() => requestAnimationFrame(() => {
        rows.slice(1).concat(fresh).forEach((el) => { el.style.transition = ""; el.style.translate = ""; el.style.opacity = ""; });
        setTimeout(() => fresh.classList.add("is-checked", "is-current"), 350);
      }));
    };
    inView(checks, async () => {
      checks.classList.add("is-in");
      await wait(500);
      const rows = [...checks.children];
      for (let k = 0; k < rows.length; k += 1) {
        rows.forEach((el, j) => { el.classList.toggle("is-checked", j <= k); el.classList.toggle("is-current", j === k); el.style.setProperty("--d", "0ms"); });
        if (k < rows.length - 1) await wait(550);
      }
      if (reduce || allReviews.length <= SHOW) return;
      for (;;) {
        await wait(2600);
        await whenLive();
        await roll();
      }
    });
  }

  /* 5. Daily deals: coupons baked by pnpm build:deals in a panel with a live countdown; ended ones drop out. */
  const dealsBox = root.querySelector("[data-bt-deals]");
  if (dealsBox) {
    const read = () => [...dealsBox.querySelectorAll("[data-bt-coupons] .bt-coupon")].map((li) => {
      const name = li.querySelector(".bt-coupon-name");
      return {
        end: +li.dataset.end,
        logo: (li.querySelector("img") || { getAttribute: () => "" }).getAttribute("src") || "",
        name: ((name && name.querySelector("b")) || {}).textContent || "",
        src: ((name && name.querySelector("span")) || {}).textContent || "",
        fig: ((li.querySelector(".bt-coupon-fig") || {}).textContent || "").trim(),
      };
    });
    const all = read();
    const panel = document.createElement("span");
    panel.className = "bt-panel bt-deals is-lit";
    panel.innerHTML = `<span class="bt-deals-head"><span class="bt-live"><i></i>Live now</span><span class="bt-deals-timer" data-timer></span></span><span class="bt-deals-list">${all.map((d, k) => `<span class="bt-deal" style="--d:${120 + k * 90}ms" data-end="${d.end}">${d.logo ? `<img src="${esc(d.logo)}" alt="" width="28" height="28" loading="lazy" decoding="async">` : "<span></span>"}<span class="bt-deal-name"><b>${esc(d.name)}</b><span>${esc(d.src)}</span></span><span class="bt-deal-fig">${esc(d.fig)}</span></span>`).join("")}<span class="bt-deals-hl"></span></span><span class="bt-deals-none">New deals land here when they go live</span>`;
    dealsBox.appendChild(panel);
    const timer = panel.querySelector("[data-timer]");
    const hl = panel.querySelector(".bt-deals-hl");
    const pad = (n) => String(n).padStart(2, "0");
    let pick = 0;
    const tick = () => {
      const now = Date.now();
      const rows = [...panel.querySelectorAll(".bt-deal")];
      rows.forEach((el) => { if (+el.dataset.end <= now) el.remove(); });
      const live = rows.filter((el) => el.isConnected);
      panel.classList.toggle("is-empty", !live.length);
      if (!live.length) { timer.textContent = ""; return live; }
      const end = Math.min(...live.map((el) => +el.dataset.end));
      const left = Math.max(0, Math.floor((end - now) / 1000));
      const d = Math.floor(left / 86400), h = Math.floor((left % 86400) / 3600), m = Math.floor((left % 3600) / 60), sec = left % 60;
      timer.textContent = `Next ends in ${d ? `${d}d ` : ""}${pad(h)}:${pad(m)}:${pad(sec)}`;
      return live;
    };
    const moveHl = (live) => {
      if (!live.length) return;
      pick %= live.length;
      const el = live[pick];
      hl.style.translate = `0 ${el.offsetTop}px`;
      hl.style.height = `${el.offsetHeight}px`;
      live.forEach((r, k) => r.classList.toggle("is-hl", k === pick));
    };
    tick();
    setInterval(tick, 1000);
    inView(dealsBox, async () => {
      dealsBox.classList.add("is-in");
      await wait(500);
      moveHl(tick());
      if (reduce) return;
      for (;;) {
        await wait(2200);
        await whenLive();
        pick += 1;
        moveHl(tick());
      }
    });
  }

  /* 7. Movie offers deck, built from the #bt-movie-offers template that pnpm build:movies bakes into home.html.
     The front offer slides out and the next one steps forward. */
  const deck = root.querySelector("[data-bt-deck]");
  const today = new Date().toISOString().slice(0, 10);
  const movieData = document.getElementById("bt-movie-offers");
  const offers = [...(movieData ? movieData.content.querySelectorAll(".mox-item") : [])]
    .filter((li) => !li.dataset.end || li.dataset.end >= today)
    .map((li) => ({
      logo: (li.querySelector(".mox-logo img") || { getAttribute: () => "" }).getAttribute("src") || "",
      name: (li.querySelector(".mox-name strong") || {}).textContent || "",
      where: (li.querySelector(".mox-name span") || {}).textContent || "",
      save: ((li.querySelector(".mox-save") || {}).textContent || "").trim(),
      facts: ((li.querySelector(".mox-facts") || {}).textContent || "").trim(),
      code: ((li.querySelector(".mox-code code") || {}).textContent || "").trim(),
    }))
    .filter((o) => o.name && o.save);
  if (deck && offers.length) {
    deck.innerHTML = offers.map((o) => `<span class="bt-panel bt-ticket is-lit">${o.logo ? `<img src="${esc(o.logo)}" alt="" width="36" height="36" loading="lazy" decoding="async">` : "<span></span>"}<span class="bt-ticket-name"><b>${esc(o.name)}</b><span>${esc(o.where)}</span></span><span class="bt-ticket-save">${esc(o.save)}${o.code ? `<code>${esc(o.code)}</code>` : ""}</span><span class="bt-ticket-facts">${esc(o.facts)}</span></span>`).join("");
    const cards = [...deck.children];
    let front = 0;
    const place = () => cards.forEach((el, k) => {
      const pos = (k - front + cards.length) % cards.length;
      el.dataset.pos = pos < 3 ? String(pos) : "rest";
    });
    place();
    if (!reduce && cards.length > 1) {
      (async () => {
        for (;;) {
          await wait(3000);
          await whenLive();
          const out = cards[front];
          out.dataset.pos = "out";
          front = (front + 1) % cards.length;
          cards.forEach((el, k) => { if (el !== out) { const pos = (k - front + cards.length) % cards.length; el.dataset.pos = pos < 3 ? String(pos) : "rest"; } });
          await wait(450);
          out.dataset.pos = "rest";
        }
      })();
    }
  }

  /* 3. Monthly recap gauge: baked by the updates build; the needle shows how much of the month was devaluations. */
  const gauge = root.querySelector("[data-bt-gauge]");
  if (gauge) {
    const total = +gauge.dataset.total || 0;
    const devals = +((gauge.querySelector('[data-kind="devaluation"] strong') || {}).textContent || 0);
    const share = total ? Math.min(devals / total, 1) : 0;
    const month = (gauge.dataset.month || "").split(" ")[0];
    const START = -120, SWEEP = 240, TICKS = 48;
    const pt = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`; };
    const track = `M ${pt(118, START)} A 118 118 0 1 1 ${pt(118, START + SWEEP)}`;
    let ticks = "";
    for (let i = 0; i <= TICKS; i += 1) {
      const deg = START + (SWEEP * i) / TICKS;
      const lit = i / TICKS <= share;
      ticks += `<path class="bt-tick${lit ? " is-lit" : ""}" d="M ${pt(140, deg)} L ${pt(i % 6 ? 133 : 128, deg)}" stroke-linecap="round" stroke-width="${i % 6 ? 1.25 : 1.75}" style="--d:${Math.round(300 + (i / TICKS) * 1100)}ms"/>`;
    }
    gauge.style.setProperty("--share", share.toFixed(4));
    gauge.insertAdjacentHTML("beforeend", `<span class="bt-dial"><svg viewBox="-160 -160 320 320" fill="none" aria-hidden="true"><defs><linearGradient id="bt-gauge-grad" gradientUnits="userSpaceOnUse" x1="0" y1="60" x2="0" y2="-118"><stop offset="0" style="stop-color:var(--gauge);stop-opacity:.1"/><stop offset="1" style="stop-color:var(--gauge)"/></linearGradient></defs>
      <circle r="152" stroke-width="10" style="fill:color-mix(in oklab,var(--b3-fg) 1.5%,transparent);stroke:color-mix(in oklab,var(--b3-fg) 5%,transparent)"/>
      <circle r="104" stroke-dasharray="1 5" style="stroke:color-mix(in oklab,var(--b3-fg) 5%,transparent)"/>${ticks}
      <path d="${track}" stroke-width="6" stroke-linecap="round" style="stroke:color-mix(in oklab,var(--b3-fg) 6%,transparent)"/>
      <path class="bt-arc" d="${track}" pathLength="1" stroke="url(#bt-gauge-grad)" stroke-width="12" stroke-linecap="round" style="filter:blur(6px);opacity:.5"/>
      <path class="bt-arc" d="${track}" pathLength="1" stroke="url(#bt-gauge-grad)" stroke-width="6" stroke-linecap="round"/></svg>
      <span class="bt-needle-wrap"><span class="bt-needle"></span></span><span class="bt-hub"></span></span>
      <span class="bt-panel bt-readout"><span class="bt-readout-num"><span data-ticker>0</span><small> of ${total}</small></span><span class="bt-readout-label">changes in ${esc(month)} were devaluations</span></span>
      <span class="bt-elbow"></span>`);
    const num = gauge.querySelector("[data-ticker]");
    inView(gauge, () => {
      gauge.classList.add("is-in");
      if (reduce) { num.textContent = devals; return; }
      const t0 = performance.now(), dur = 1400;
      const step = (t) => {
        const p = Math.min((t - t0) / dur, 1);
        num.textContent = Math.round(devals * (1 - Math.pow(1 - p, 4)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* 4. Bank support command palette: types a bank's name, then lists its escalation order from support-data.js. */
  const command = root.querySelector("[data-bt-command]");
  const BANKS = ["HDFC Bank", "SBI Card", "ICICI Bank", "Axis Bank"];
  const LOGOS = { "HDFC Bank": "hdfc", "SBI Card": "sbin", "ICICI Bank": "icic", "Axis Bank": "utib" };
  const startCommand = () => {
    const contacts = window.SUPPORT_CONTACTS || {};
    const banks = BANKS.map((name) => {
      const c = contacts[name];
      if (!c) return null;
      const items = [];
      if (c.care && c.care[0]) items.push({ icon: "phone", label: `Call ${c.care[0]}` });
      if (c.l1Email && c.l1Email[0]) items.push({ icon: "mail", label: c.l1Email[0] });
      if (c.l2Email && c.l2Email[0]) items.push({ icon: "up", label: c.l2Email[0] });
      return items.length ? { name, items, logo: `/assets/bank-logos/${LOGOS[name]}.svg` } : null;
    }).filter(Boolean);
    if (!command || !banks.length) return;
    command.innerHTML = `<span class="bt-banks">${banks.map((b) => `<span class="bt-bank"><img src="${b.logo}" alt="" width="22" height="22" loading="lazy" decoding="async"></span>`).join("")}<span class="bt-banks-more">+${Math.max(0, Object.keys(contacts).length - banks.length)}</span></span><span class="bt-panel is-lit"><span class="bt-cmd-search">${icon("search")}<span class="bt-cmd-query"><span data-q></span><span class="bt-caret"></span></span><span class="bt-kbd">Esc</span></span><span class="bt-cmd-rule"></span><span class="bt-cmd-heading">Contact in this order</span><span class="bt-cmd-list"><span class="bt-cmd-hl"></span><span data-items></span></span></span>`;
    const q = command.querySelector("[data-q]");
    const caret = command.querySelector(".bt-caret");
    const list = command.querySelector("[data-items]");
    const render = (b) => {
      list.innerHTML = b.items.map((it, k) => `<span class="bt-cmd-item" style="--d:${k * 40}ms">${icon(it.icon)}<span>${esc(it.label)}</span><span class="bt-kbd">${k + 1}</span></span>`).join("");
    };
    const type = async (name, delay) => {
      caret.hidden = false;
      q.textContent = "";
      if (!reduce) {
        await wait(delay);
        for (let k = 1; k <= name.length; k += 1) { q.textContent = name.slice(0, k); await wait(55); }
      }
      q.textContent = name;
      caret.hidden = true;
    };
    const chips = [...command.querySelectorAll(".bt-bank")];
    const run = async (b, first) => {
      chips.forEach((c, k) => c.classList.toggle("is-on", banks[k] === b));
      if (first) {
        render(b);
        await type(b.name, 300);
        command.classList.add("is-done");
        return;
      }
      // The old bank's rows stay, dimmed, while the next name types; then the new rows swap in.
      command.classList.add("is-dim");
      await type(b.name, 250);
      command.classList.remove("is-done");
      render(b);
      command.classList.remove("is-dim");
      requestAnimationFrame(() => requestAnimationFrame(() => command.classList.add("is-done")));
    };
    inView(command, async () => {
      await run(banks[0], true);
      if (reduce || banks.length < 2) return;
      for (let n = 1; ; n = (n + 1) % banks.length) {
        await wait(3600);
        await whenLive();
        await run(banks[n], false);
      }
    });
  };
  if (window.SUPPORT_CONTACTS) startCommand(); else window.addEventListener("load", startCommand, { once: true });

  /* 2 and 6 need the updates index (same file the site search uses). */
  fetch("/assets/updates-index.json", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((data) => {
      const items = (data.items || []).filter((i) => i.published && i.title && i.section !== "tech")
        .sort((a, b) => (a.published < b.published ? 1 : -1));
      if (!items.length) return;
      buildInbox(items);
      buildCalendar(items);
    })
    .catch(() => {});

  // Days since a post, counted in IST like the rest of the site's dates.
  const istToday = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const ago = (key) => {
    const days = Math.round((Date.parse(istToday) - Date.parse(key.slice(0, 10))) / 864e5);
    if (days <= 0) return "Today";
    if (days < 7) return `${days}d`;
    if (days < 60) return `${Math.floor(days / 7)}w`;
    const [, m, d] = key.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]}`;
  };

  function buildInbox(items) {
    const box = root.querySelector("[data-bt-inbox]");
    if (!box) return;
    const recent = items.filter((i) => Date.parse(istToday) - Date.parse(i.published.slice(0, 10)) <= 30 * 864e5);
    const pool = recent.length >= 4 ? recent : items.slice(0, 8);
    const offers = pool.filter((i) => i.type === "offer").length;
    box.innerHTML = `<span class="bt-panel is-lit"><span class="bt-inbox-head">Updates${icon("chevron")}${icon("dots", "is-end")}${icon("settings")}</span><span class="bt-tabs"><span class="bt-tab">All<b>${pool.length}</b></span><span class="bt-tab">News<b>${pool.length - offers}</b></span><span class="bt-tab">Offers<b>${offers}</b></span></span><span class="bt-rows"></span></span>`;
    const rowsEl = box.querySelector(".bt-rows");
    const queue = pool.slice(0, 8);
    const row = (i) => {
      const who = i.issuer || i.merchant || "";
      const logo = i.tile && i.tile.logo;
      const initials = who.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "a.";
      const avatar = logo ? `<span class="bt-avatar"><img src="${esc(logo)}" alt="" width="16" height="16" loading="lazy" decoding="async"></span>` : `<span class="bt-avatar is-text">${esc(initials)}</span>`;
      const el = document.createElement("span");
      el.className = "bt-row";
      el.dataset.cat = LABELS[i.category] ? i.category : "news";
      el.innerHTML = `<span class="bt-row-dot"></span>${avatar}<span class="bt-row-cat">${esc(({ devaluation: "Devaluation", revaluation: "Revaluation", launch: "Launch", cashback: "Cashback", "spend-offer": "Offer", announcement: "News" })[i.category] || (i.type === "offer" ? "Offer" : "News"))}</span><span class="bt-row-title">${esc(i.title)}</span><span class="bt-row-time">${ago(i.published)}</span>`;
      return el;
    };
    const ROWS = 4;
    // Start with four older posts, then land the four newest on top one by one, so the feed
    // settles on the real latest posts in order.
    const older = queue.slice(ROWS, ROWS * 2);
    const start = reduce || older.length < ROWS ? queue.slice(0, ROWS) : older;
    const incoming = start === older ? queue.slice(0, ROWS).reverse() : [];
    start.forEach((i) => { const el = row(i); if (!reduce) el.classList.add("is-enter"); rowsEl.appendChild(el); });
    const enter = () => {
      const rows = [...rowsEl.children];
      rows.forEach((el, k) => { el.style.transitionDelay = `${150 + k * 80}ms`; });
      requestAnimationFrame(() => requestAnimationFrame(() => rows.forEach((el) => { el.classList.remove("is-enter"); })));
      setTimeout(() => rows.forEach((el) => { el.style.transitionDelay = ""; }), 1200);
    };
    const turn = (item) => {
      const before = new Map([...rowsEl.children].map((el) => [el, el.getBoundingClientRect().top]));
      const fresh = row(item);
      fresh.classList.add("is-enter");
      rowsEl.prepend(fresh);
      const last = rowsEl.children[ROWS];
      if (last) last.remove();
      // FLIP: slide the rows that moved down into their new places.
      for (const [el, top] of before) {
        if (!el.isConnected) continue;
        const dy = top - el.getBoundingClientRect().top;
        if (!dy) continue;
        el.style.transition = "none";
        el.style.translate = `0 ${dy}px`;
      }
      requestAnimationFrame(() => requestAnimationFrame(() => {
        fresh.classList.remove("is-enter");
        for (const el of before.keys()) { el.style.transition = ""; el.style.translate = ""; }
      }));
    };
    if (reduce) return;
    inView(box, async () => {
      enter();
      for (const item of incoming) {
        await wait(2400);
        await whenLive();
        turn(item);
      }
    }, 0.4);
  }

  // Rare UI subscription-calendar look (https://rareui.com, © 2026 Swami Malode, MIT + Commons Clause +
  // Attribution): day tiles with the first post's logo and a dot per post, coloured by category.
  // Beside it, a panel shows the posts of the lit day; the light walks back through the month's posting days.
  function buildCalendar(items) {
    const cal = root.querySelector("[data-bt-cal]");
    if (!cal) return;
    const latest = items[0].published.slice(0, 10);
    const [y, m] = latest.split("-").map(Number);
    const byDay = new Map();
    for (const i of items) {
      const key = i.published.slice(0, 10);
      if (!key.startsWith(latest.slice(0, 7))) continue;
      const d = Number(key.slice(8));
      byDay.set(d, [...(byDay.get(d) || []), i]);
    }
    const first = new Date(y, m - 1, 1);
    const lead = (first.getDay() + 6) % 7; // weeks start on Monday
    const count = new Date(y, m, 0).getDate();
    const cellCount = Math.ceil((lead + count) / 7) * 7;
    let cells = "";
    for (let k = 0; k < cellCount; k += 1) {
      const d = k - lead + 1;
      if (d < 1 || d > count) { cells += '<span class="bt-cal-blank"></span>'; continue; }
      const list = (byDay.get(d) || []).slice().reverse();
      const withLogo = list.find((i) => i.tile && i.tile.logo);
      const logo = withLogo ? `<img class="bt-cal-logo" src="${esc(withLogo.tile.logo)}" alt="" width="15" height="15" loading="lazy" decoding="async"${withLogo.tile.invertOnDark ? " data-invert-dark" : ""}>` : "";
      const dots = list.slice(0, 3).map((i) => `<i data-cat="${esc(LABELS[i.category] ? i.category : "news")}"></i>`).join("");
      cells += `<span class="bt-cal-day${list.length ? " has-items" : ""}" data-day="${d}" style="--i:${k}">${logo}${dots ? `<span class="bt-cal-dots">${dots}</span>` : ""}<span class="bt-cal-num">${String(d).padStart(2, "0")}</span></span>`;
    }
    const posts = [...byDay.values()].reduce((n, l) => n + l.length, 0);
    const month = first.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
    const monthLong = first.toLocaleDateString("en-US", { month: "short" });
    cal.innerHTML = `<span class="bt-cal-wrap"><span class="bt-panel is-lit bt-cal-panel"><span class="bt-cal-top"><span class="bt-cal-month">${month} <span>${y}</span></span><span class="bt-cal-sum"><span>This month</span><b>${posts} ${posts === 1 ? "update" : "updates"}</b></span></span><span class="bt-cal-week"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></span><span class="bt-cal-days">${cells}</span></span><span class="bt-panel bt-spot"><span class="bt-spot-date" data-spot-date></span><span class="bt-spot-list" data-spot-list></span></span></span>`;
    const link = root.querySelector("[data-bt-cal-link]");
    const days = [...byDay.keys()].sort((p, q) => q - p); // newest first
    const spotDate = cal.querySelector("[data-spot-date]");
    const spotList = cal.querySelector("[data-spot-list]");
    const spot = cal.querySelector(".bt-spot");
    const short = { devaluation: "Devaluation", revaluation: "Revaluation", launch: "Launch", cashback: "Cashback", "spend-offer": "Offer", announcement: "News" };
    const show = (d) => {
      cal.querySelectorAll(".bt-cal-day.is-sel").forEach((el) => el.classList.remove("is-sel"));
      const cell = cal.querySelector(`[data-day="${d}"]`);
      if (cell) cell.classList.add("is-sel");
      const list = byDay.get(d) || [];
      const wd = new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short" });
      spotDate.innerHTML = `<b>${d} ${monthLong}</b><span>${wd} · ${list.length} ${list.length === 1 ? "post" : "posts"}</span>`;
      spotList.innerHTML = list.slice(0, 3).map((i) => {
        const cat = LABELS[i.category] ? i.category : "news";
        const lg = i.tile && i.tile.logo;
        return `<span class="bt-spot-item" data-cat="${esc(cat)}">${lg ? `<span class="bt-avatar"><img src="${esc(lg)}" alt="" width="16" height="16" loading="lazy" decoding="async"></span>` : '<span class="bt-avatar is-text">a.</span>'}<span class="bt-spot-text"><em>${esc(short[i.category] || (i.type === "offer" ? "Offer" : "News"))}</em><span>${esc(i.title)}</span></span></span>`;
      }).join("") + (list.length > 3 ? `<span class="bt-spot-more">+${list.length - 3} more</span>` : "");
      if (link) link.href = `https://avhishek.in/updates?date=${latest.slice(0, 8)}${String(d).padStart(2, "0")}`;
    };
    show(days[0]);
    const swap = async (d) => {
      spot.classList.add("is-swap");
      await wait(220);
      show(d);
      spot.classList.remove("is-swap");
    };
    if (reduce) { cal.classList.add("is-in"); return; }
    inView(cal, async () => {
      cal.classList.add("is-in");
      if (days.length < 2) return;
      for (let n = 1; ; n = (n + 1) % days.length) {
        await wait(n === 1 ? 3200 : 2600);
        await whenLive();
        await swap(days[n]);
      }
    }, 0.3);
  }
})();
