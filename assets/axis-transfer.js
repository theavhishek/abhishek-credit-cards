/* Axis transfer ratio calculator (/calculator/axis-transfer-ratios).
   Data: assets/axis-transfer-data.js (window.AXIS_TRANSFER). The tables on the
   page are baked from the same data by scripts/axis-transfer/build.mjs, so the
   page reads fine without JavaScript; this file only runs the calculator. */
(() => {
  const D = window.AXIS_TRANSFER;
  const form = document.getElementById("atForm");
  if (!D || !form) return;

  const $ = (id) => document.getElementById(id);
  const inr = new Intl.NumberFormat("en-IN");
  const fmt = (n) => inr.format(Math.round(n));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const ratio = (s) => s.split(":").map(Number);
  const convert = (pts, r) => { const [a, b] = ratio(r); return Math.floor((pts * b) / a); };
  const lakh = (n) => (n >= 100000 ? `${inr.format(n / 100000)} lakh` : fmt(n));

  const cards = Object.fromEntries(D.cards.map((c) => [c.key, c]));
  const partners = Object.fromEntries(D.partners.map((p) => [p.id, p]));
  const DEFAULT_PTS = { er: 100000, em: 20000 };

  const el = {
    partner: $("atPartner"),
    points: $("atPoints"),
    pointsLabel: $("atPointsLabel"),
    pointsHint: $("atPointsHint"),
    slip: $("atSlip"),
    route: $("atRoute"),
    from: $("atFromLab"),
    to: $("atToMono"),
    toLab: $("atToLab"),
    ratioPill: $("atRatio"),
    who: $("atWho"),
    group: $("atGroup"),
    big: $("atBig"),
    bigSub: $("atBigSub"),
    list: $("atBreak"),
    compare: $("atCompare"),
    note: $("atNote"),
    rankLead: $("atRankLead"),
    rank: $("atRank"),
    table: document.querySelector("[data-at-table]"),
  };

  let typed = false;

  const readPoints = () => {
    const n = Number(String(el.points.value).replace(/[^\d.]/g, ""));
    return Number.isFinite(n) ? Math.floor(n) : 0;
  };

  const monogram = (name) => {
    const w = name.replace(/^The /, "").replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter(Boolean);
    return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
  };

  const logo = (p) => (p.logo
    ? `<img class="at-logo" src="${p.logo}" alt="" width="36" height="36" loading="lazy" decoding="async">`
    : `<span class="at-logo at-mono" data-group="${p.group}" aria-hidden="true">${esc(monogram(p.name))}</span>`);

  function state() {
    const key = form.querySelector('input[name="atCard"]:checked')?.value || "mb";
    return { card: cards[key], partner: partners[el.partner.value] || D.partners[0], pts: readPoints() };
  }

  function row(label, value, cls = "") {
    return `<div${cls ? ` class="${cls}"` : ""}><dt>${label}</dt><dd>${value}</dd></div>`;
  }

  function render() {
    const { card, partner, pts } = state();
    const cur = D.currency[card.cur];
    const r = partner.r[card.key];
    const [a, b] = ratio(r);
    const got = convert(pts, r);
    const gi = partner.group === "A" ? 1 : 2;
    const cap = card.cap[gi];
    const capMiles = partner.id === "milesandmore" ? Math.min(convert(cap, r), 200000) : convert(cap, r);
    const used = Math.floor(pts / a) * a;

    el.pointsLabel.textContent = `${cur.name} to transfer`;
    el.pointsHint.textContent = `Axis needs at least ${fmt(cur.min)} ${cur.name} in one transfer.`;

    // Route picture
    el.from.textContent = card.cur === "er" ? "EDGE Reward Points" : "EDGE Miles";
    if (partner.logo) {
      el.to.className = "at-bubble at-bubble-logo";
      el.to.innerHTML = `<img src="${partner.logo}" alt="" width="44" height="44" decoding="async">`;
    } else {
      el.to.className = "at-bubble at-mono";
      el.to.textContent = monogram(partner.name);
    }
    el.to.dataset.group = partner.group;
    el.toLab.textContent = partner.name;
    el.ratioPill.innerHTML = `${a} : ${b}`;
    el.route.classList.remove("is-fly");
    void el.route.offsetWidth;
    el.route.classList.add("is-fly");

    el.who.textContent = `${card.long} to ${partner.name}`;
    el.group.textContent = `Group ${partner.group}`;
    el.group.dataset.group = partner.group;

    el.big.innerHTML = `${fmt(got)}`;
    el.bigSub.textContent = `${partner.name} miles or points for ${fmt(pts)} ${cur.name}, at ${a} ${a === 1 ? cur.name.replace(/s$/, "") : cur.name} = ${b} partner ${b === 1 ? "mile or point" : "miles or points"}.`;

    let list = row("Ratio", `${a} : ${b}`);
    if (used !== pts && pts > 0) list += row(`${cur.name} left over`, fmt(pts - used));
    list += row(`Your yearly Group ${partner.group} limit`, `${lakh(cap)} ${cur.short}`);
    list += row(`Your whole Group ${partner.group} limit gets`, fmt(capMiles));
    list += row("Reaches your account", partner.tat);
    el.list.innerHTML = list;

    // Before 1 Jan 2027 (only the two cards Axis revised)
    let cmp = "";
    if (card.revised) {
      const was = partner.was && partner.was[card.key];
      if (was) {
        const before = convert(pts, was);
        const drop = before > 0 ? Math.round(((before - got) / before) * 100) : 0;
        const pct = before > 0 ? Math.max(4, Math.round((got / before) * 100)) : 0;
        cmp = `<p class="at-cmp-head"><span>Before 1 Jan 2027</span><b class="at-cmp-chip">${drop}% fewer</b></p>
          <div class="at-bars">
            <div class="at-bar"><span class="at-bar-lab">Till 31 Dec 2026 <small>${was.replace(":", " : ")}</small></span><span class="at-bar-track"><i style="--w:100%"></i></span><b>${fmt(before)}</b></div>
            <div class="at-bar is-now"><span class="at-bar-lab">From 1 Jan 2027 <small>${a} : ${b}</small></span><span class="at-bar-track"><i style="--w:${pct}%"></i></span><b>${fmt(got)}</b></div>
          </div>`;
      } else if (partner.wasUnknown) {
        cmp = `<p class="at-cmp-head"><span>Before 1 Jan 2027</span></p><p class="at-cmp-same">Axis listed IndiGo BluChip under an introductory offer, so its older ratio isn’t shown here.</p>`;
      } else {
        cmp = `<p class="at-cmp-head"><span>Before 1 Jan 2027</span><b class="at-cmp-chip is-same">No change</b></p><p class="at-cmp-same">${partner.name} was already ${a} : ${b} on ${card.name}.</p>`;
      }
      if (card.capWas) cmp += `<p class="at-cmp-same">Yearly limits also dropped: Group A ${lakh(card.capWas[1])} to ${lakh(card.cap[1])}, Group B ${lakh(card.capWas[2])} to ${lakh(card.cap[2])} points.</p>`;
    }
    el.compare.innerHTML = cmp;
    el.compare.hidden = !cmp;

    // Warnings
    const notes = [];
    if (pts > 0 && pts < cur.min) notes.push(`That’s below Axis’s minimum of ${fmt(cur.min)} ${cur.name} a transfer.`);
    if (pts > cap) notes.push(`That’s more than your yearly Group ${partner.group} limit of ${lakh(cap)} ${cur.short}. You can move up to ${fmt(capMiles)} here this year.`);
    if (partner.id === "milesandmore") {
      const minPts = Math.ceil((3000 * a) / b);
      notes.push(`Miles & More has its own limits: at least 3,000 miles a transfer (${fmt(minPts)} ${cur.name} on this card) and at most 2,00,000 miles a calendar year.`);
      if (got > 200000) notes.push(`You’d go past the 2,00,000 Miles & More cap for the year.`);
    }
    if (partner.id === "turkish") notes.push("Turkish Airlines takes only one transfer a day. Any more that day fail.");
    el.note.innerHTML = notes.map((n) => `<span>${esc(n)}</span>`).join("");
    el.note.hidden = !notes.length;

    renderRank(card, pts, partner.id);
    highlightColumn(card.key);
    syncUrl(card.key, partner.id);
  }

  function renderRank(card, pts, current) {
    const cur = D.currency[card.cur];
    const rows = D.partners.map((p) => ({ p, got: convert(pts, p.r[card.key]), val: ratio(p.r[card.key])[1] / ratio(p.r[card.key])[0] }));
    rows.sort((x, y) => y.val - x.val || x.p.name.localeCompare(y.p.name));
    const top = Math.max(...rows.map((x) => x.val)) || 1;
    el.rankLead.textContent = `What ${fmt(pts)} ${cur.name} on ${card.name} get at each partner, best ratio first. Tap one to open it in the calculator.`;
    el.rank.innerHTML = rows.map(({ p, got, val }) => {
      const r = p.r[card.key];
      const was = card.revised && p.was && p.was[card.key];
      return `<li${p.id === current ? ' class="is-current"' : ""}>
        <button type="button" data-partner="${p.id}" aria-label="${esc(p.name)}: ${fmt(got)}, ratio ${r.replace(":", " to ")}${was ? `, was ${was.replace(":", " to ")}` : ""}. Show in the calculator">
          <span class="at-rank-name">${logo(p)}<span><b>${esc(p.name)}</b><small>Group ${p.group} · ${esc(r)}${was ? ` · was <s>${esc(was)}</s>` : ""}</small></span></span>
          <span class="at-rank-bar" aria-hidden="true"><i style="--w:${Math.max(3, Math.round((val / top) * 100))}%"></i></span>
          <span class="at-rank-val">${fmt(got)}</span>
        </button>
      </li>`;
    }).join("");
  }

  function highlightColumn(key) {
    if (!el.table) return;
    el.table.querySelectorAll(".is-col").forEach((n) => n.classList.remove("is-col"));
    el.table.querySelectorAll(`[data-col="${key}"]`).forEach((n) => n.classList.add("is-col"));
  }

  function syncUrl(card, partner) {
    try {
      const u = new URL(location.href);
      u.searchParams.set("card", card);
      u.searchParams.set("partner", partner);
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    } catch (e) { /* file:// or old browser */ }
  }

  // Events
  form.addEventListener("change", (e) => {
    if (e.target.name === "atCard" && !typed) {
      el.points.value = fmt(DEFAULT_PTS[cards[e.target.value].cur]);
    }
    render();
  });
  el.points.addEventListener("input", () => {
    typed = true;
    const caret = el.points.value.length - el.points.selectionStart;
    const n = readPoints();
    el.points.value = el.points.value.trim() === "" ? "" : fmt(n);
    const pos = Math.max(0, el.points.value.length - caret);
    try { el.points.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
    render();
  });
  form.addEventListener("submit", (e) => e.preventDefault());

  el.rank.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-partner]");
    if (!btn) return;
    el.partner.value = btn.dataset.partner;
    render();
    const out = document.getElementById("atSlip");
    if (out && out.getBoundingClientRect().top < 0) out.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  });

  // Table rows open that partner for the highlighted card
  if (el.table) {
    el.table.addEventListener("click", (e) => {
      const cell = e.target.closest("[data-col]");
      const tr = e.target.closest("tr[data-partner]");
      if (!tr) return;
      if (cell && cell.dataset.col) {
        const input = form.querySelector(`input[name="atCard"][value="${cell.dataset.col}"]`);
        if (input) input.checked = true;
      }
      el.partner.value = tr.dataset.partner;
      if (!typed) el.points.value = fmt(DEFAULT_PTS[state().card.cur]);
      render();
      document.getElementById("tool")?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    });
  }

  // Deep links: ?card=mb&partner=airindia&points=50000
  try {
    const q = new URLSearchParams(location.search);
    const c = q.get("card");
    if (c && cards[c]) {
      const input = form.querySelector(`input[name="atCard"][value="${c}"]`);
      if (input) input.checked = true;
      el.points.value = fmt(DEFAULT_PTS[cards[c].cur]);
    }
    const p = q.get("partner");
    if (p && partners[p]) el.partner.value = p;
    const n = Number(q.get("points"));
    if (n > 0) { el.points.value = fmt(Math.floor(n)); typed = true; }
  } catch (e) { /* ignore */ }

  render();
})();
