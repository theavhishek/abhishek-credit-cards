/* Homepage "What's new": draws each tile's picture in the same animated style as the
   Explore section (home-explore.css), from the same live data the bento already uses:
   review images from #hm-reviews, the recap counts, deal brands, updates-index.json.
   The older bento visuals stay in the page (builds and tests write them) but are hidden
   once this runs. Every picture is decorative (aria-hidden); link text carries the content. */
(() => {
  const root = document.querySelector(".hm-bento");
  if (!root) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const LABELS = { devaluation: "Devaluation", revaluation: "Revaluation", launch: "Card launch", cashback: "Cashback deal", "spend-offer": "Offer", announcement: "News", banking: "Banking", travel: "Travel", recap: "Recap" };
  const visual = (cls) => root.querySelector(`.bt-card-${cls} .bt-visual`);
  const put = (cls, html) => {
    const v = visual(cls);
    if (!v) return null;
    v.insertAdjacentHTML("beforeend", html);
    return v.lastElementChild;
  };
  const icon = (d, size = 36) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const hub = (d) => `<span class="ex-hub"><span class="ex-halo ex-halo-outer" data-ex-anim></span><span class="ex-halo ex-halo-inner" data-ex-anim></span><span class="ex-accent-tile">${icon(d)}</span></span>`;
  const fill6 = (list) => { const out = []; for (let i = 0; list.length && out.length < 6; i++) out.push(list[i % list.length]); return out; };
  const track = (items, chip) => {
    const six = fill6(items).map(chip).join("");
    return `<span class="ex-track-mask"><span class="ex-track-pos"><span class="ex-track" data-ex-anim>${six}${six}${six}</span></span></span>`;
  };

  /* Card reviews: the newest review card images slide past the reviews tile. */
  const reviewImgs = [...document.querySelectorAll("#hm-reviews .hm-review-media img")].slice(0, 6)
    .map((img) => img.getAttribute("src")).filter(Boolean);
  if (reviewImgs.length) {
    put("reviews", `<span class="bw-art ex-art-connect">${track(reviewImgs, (src) => `<span class="ex-chip bw-card-chip"><img src="${esc(src)}" alt="" width="62" height="35" loading="lazy" decoding="async"></span>`)}${hub('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h6M9 13h6M9 17h4"/>')}</span>`);
  }

  /* Daily deals: today's deal brands slide past the deals tile. */
  const now = Date.now();
  const dealLogos = [...root.querySelectorAll(".bt-coupon")]
    .filter((li) => !li.dataset.end || +li.dataset.end > now)
    .map((li) => (li.querySelector("img") || {}).getAttribute?.("src")).filter(Boolean);
  const brandLogos = dealLogos.length ? dealLogos : ["/assets/brands/amazon.webp", "/assets/brands/amazon-pay.webp", "/assets/brands/flipkart.webp"];
  put("deals", `<span class="bw-art ex-art-connect">${track(brandLogos, (src) => `<span class="ex-chip bw-brand-chip"><img src="${esc(src)}" alt="" width="32" height="32" loading="lazy" decoding="async"></span>`)}${hub('<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>')}</span>`);

  /* Monthly recap: one coin per kind of change pops out of the month's box. */
  const KIND = { devaluation: "#ef4444", revaluation: "#22c55e", launch: "#6366f1", offer: "#0ea5e9", other: "#64748b" };
  const SPOTS = [[-136, -86, 40, -12, 4.6], [-84, -138, 38, 8, 5.4], [36, -154, 40, 10, 4.2], [88, -120, 42, -8, 5.8], [140, -96, 38, 14, 4.9]];
  const rows = [...root.querySelectorAll(".bt-recap-row")].map((r) => ({ kind: r.dataset.kind, n: (r.querySelector("strong") || {}).textContent || "" }));
  const month = (root.querySelector(".bt-recap-month") || {}).textContent || "";
  const total = (root.querySelector(".bt-recap-total strong") || {}).textContent || "";
  if (rows.length) {
    const coins = rows.slice(0, 5).map((r, i) => {
      const [x, y, s, rot, d] = SPOTS[i];
      return `<span class="ex-coin" style="--x:${x}px;--y:${y}px;--s:${s}px;--c:${KIND[r.kind] || KIND.other};--r:${rot}deg;--d:${d}s;--i:${i < 2 ? i : i + 1}"><span data-ex-anim>${esc(r.n)}</span></span>`;
    });
    coins.splice(2, 0, `<span class="ex-coin" style="--x:-26px;--y:-124px;--s:50px;--c:var(--ex-accent);--r:-4deg;--d:5s;--i:2"><span data-ex-anim>${esc(total)}</span></span>`);
    const legend = rows.slice(0, 5).map((r) => `<i style="--c:${KIND[r.kind] || KIND.other}"></i>`).join("");
    put("recap", `<span class="bw-art ex-art-box"><span class="ex-live bw-label"><span class="bw-legend">${legend}</span>${esc(month)} · ${esc(total)} changes</span><span class="ex-rings" data-ex-anim><span></span><span></span><span></span></span><span class="ex-coins">${coins.join("")}</span>
      <svg class="ex-box" viewBox="0 0 240 132"><defs><linearGradient id="bw-box-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".015"/><stop offset="1" stop-color="currentColor" stop-opacity=".1"/></linearGradient></defs><path class="ex-fill" d="M52 30h136l10 18H42z"/><path d="M52 30h136l10 18H42z" fill="#000" fill-opacity=".14"/><path class="ex-fill" d="M42 48 16 40l12-20 24 10z"/><path d="M42 48 16 40l12-20 24 10z" fill="currentColor" fill-opacity=".04"/><path class="ex-fill" d="M198 48l28-14-14-20-24 16z"/><path d="M198 48l28-14-14-20-24 16z" fill="currentColor" fill-opacity=".03"/><rect class="ex-fill" x="42" y="48" width="156" height="86"/><rect x="42" y="48" width="156" height="86" fill="url(#bw-box-shade)"/></svg></span>`);
  }

  /* Movie offers: the three ticket apps and the two kinds of offer flow into the ticket tile. */
  const tag = (x, y, w, c, t) => `<g style="--c:${c}"><rect class="ex-fill" x="${x}" y="${y}" width="${w}" height="24" rx="12"/><rect class="ex-tint" x="${x}" y="${y}" width="${w}" height="24" rx="12"/><text x="${x + w / 2}" y="${y + 12.5}" dominant-baseline="central">${t}</text></g>`;
  const WIRES = ["M126 62H150Q160 62 160 72V84Q160 94 170 94H196", "M316 38H300Q290 38 290 48V78Q290 88 280 88H264", "M352 108H264", "M328 172H300Q290 172 290 162V138Q290 128 280 128H264", "M124 162H150Q160 162 160 152V132Q160 122 170 122H196", "M150 20H220Q230 20 230 30V74", "M84 108H196"];
  const DOTS = [[126, 62], [316, 38], [352, 108], [328, 172], [124, 162], [150, 20], [84, 108]];
  const flow = (id, tags, glyph) => `<span class="bw-art ex-art-flow"><svg class="ex-flow" viewBox="0 0 460 210">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="ex-stop-a"/><stop offset=".55" class="ex-stop-b"/><stop offset="1" class="ex-stop-c"/></linearGradient></defs>
    <g class="ex-wires" fill="none" stroke-width="1.5" stroke-linecap="round">${WIRES.map((d) => `<path d="${d}"/>`).join("")}</g>
    <g class="ex-pulses" fill="none" stroke-width="2" stroke-linecap="round" stroke-dasharray="11 100">${WIRES.map((d, i) => `<path data-ex-anim pathLength="100" style="--d:${2.6 + (i % 3) * 0.5}s;--i:${i}" d="${d}"/>`).join("")}</g>
    <g class="ex-dots" stroke-width="1.5">${DOTS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join("")}</g>
    <g class="ex-tags" font-size="11.5" font-weight="500" text-anchor="middle">${tags}</g>
    <rect class="ex-flow-halo" data-ex-anim x="184" y="62" width="92" height="92" rx="26"/>
    <rect x="196" y="74" width="68" height="68" rx="19" fill="url(#${id})"/>
    <rect x="196.5" y="74.5" width="67" height="67" rx="18.5" fill="none" stroke="#fff" stroke-opacity=".4"/>
    <g transform="translate(214 92) scale(1.34)" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>
  </svg></span>`;
  put("movies", flow("bw-flow-movies",
    tag(16, 50, 110, "#ef4444", "BookMyShow") + tag(316, 26, 108, "#8b5cf6", "District") + tag(352, 96, 96, "#0ea5e9", "PVR INOX") + tag(328, 160, 112, "#22c55e", "Free tickets") + tag(24, 150, 100, "#f59e0b", "Buy 1 get 1"),
    '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>'));

  /* Button + cursor pictures (news and bank support). */
  const action = (label, glyph, chip) => `<span class="bw-art ex-art-action"><span class="ex-glow" data-ex-anim></span><span class="ex-press"><span class="ex-ripple" data-ex-anim></span><span class="ex-button" data-ex-anim>${icon(glyph, 18)}${label}</span><svg class="ex-cursor" data-ex-anim viewBox="0 0 24 24" width="24" height="24"><path d="M4 2.5 19.5 11l-6.8 1.9L10 19.8z" stroke-width="1.6" stroke-linejoin="round"/></svg></span>${chip}</span>`;
  const supportCount = (root.querySelector('.bt-card-support [data-count="support-banks"]') || {}).textContent || "26";
  put("support", action("Call your bank", '<path d="M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384"/>',
    `<span class="ex-vpa bw-chip"><i>Helpline</i><i>Nodal officer</i><i>RBI</i><span>${esc(supportCount)} banks</span></span>`));
  const news = put("updates", action("Read the latest", '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>', `<span class="ex-vpa bw-chip" data-bw-latest><i>Latest</i><span>News and offers</span></span>`));

  /* Updates calendar: a gauge of how far the month has gone, with this month's update count. */
  const ist = new Date(Date.now() + 5.5 * 3600e3);
  const y = ist.getUTCFullYear(), m = ist.getUTCMonth(), day = ist.getUTCDate();
  const daysIn = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const SEGS = ["M38.02 130.07A92 92 0 0 1 54.45 79.49", "M56.72 76.38A92 92 0 0 1 99.74 45.12", "M103.41 43.93A92 92 0 0 1 156.59 43.93", "M160.26 45.12A92 92 0 0 1 203.28 76.38", "M205.55 79.49A92 92 0 0 1 221.98 130.07"];
  const TICKS = [[68, 132, 76, 132, 1], [70.11, 115.95, 73.98, 116.99], [76.31, 101, 79.77, 103], [86.16, 88.16, 91.82, 93.82, 1], [99, 78.31, 101, 81.77], [113.95, 72.11, 114.99, 75.98], [130, 70, 130, 78, 1], [146.05, 72.11, 145.01, 75.98], [161, 78.31, 159, 81.77], [173.84, 88.16, 168.18, 93.82, 1], [183.69, 101, 180.23, 103], [189.89, 115.95, 186.02, 116.99], [192, 132, 184, 132, 1]];
  const gauge = put("calendar", `<span class="bw-art ex-art-gauge"><span class="ex-live"><span class="ex-ping"><span data-ex-anim></span></span>${MONTHS[m]} ${y}</span><span class="ex-emi" data-bw-count>Day ${day} of ${daysIn}</span><span class="ex-gauge-wrap"><svg class="ex-gauge" viewBox="0 0 260 150">
    <g class="ex-segs" fill="none" stroke-width="30">${SEGS.map((d) => `<path d="${d}"/>`).join("")}</g>
    <path class="ex-dial" d="M60 132A70 70 0 0 1 200 132Z"/>
    <g class="ex-ticks" stroke-width="1.4" stroke-linecap="round">${TICKS.map(([a, b, c, d, k]) => `<line${k ? ' class="is-major"' : ""} x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`).join("")}</g>
    <path class="ex-hubcap" d="M94 132A36 36 0 0 1 166 132Z"/>
    <g transform="translate(130 132)"><g class="ex-needle" data-bw-needle style="--ex-angle:-90deg"><path d="M-4.5 0 L-1 -84 Q0 -87 1 -84 L4.5 0 Z"/></g><circle class="ex-pin" r="9" stroke-width="3"/></g>
  </svg></span></span>`);

  fetch("/assets/updates-index.json", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      const items = (data && data.items) || [];
      const key = `${y}-${String(m + 1).padStart(2, "0")}`;
      const count = items.filter((it) => String(it.published || "").startsWith(key)).length;
      const countEl = gauge && gauge.querySelector("[data-bw-count]");
      if (countEl && count) countEl.textContent = `${count} update${count === 1 ? "" : "s"}`;
      const latest = items.find((it) => it.category !== "recap");
      const chip = news && news.querySelector("[data-bw-latest]");
      if (chip && latest) chip.innerHTML = `<i>${esc(LABELS[latest.category] || "Update")}</i><span>${esc(latest.issuer || latest.title)}</span>`;
    })
    .catch(() => {});

  const swing = () => {
    if (!gauge) return;
    const value = day / daysIn;
    gauge.querySelector("[data-bw-needle]").style.setProperty("--ex-angle", `${-90 + value * 180}deg`);
    gauge.querySelectorAll(".ex-segs path").forEach((seg, i) => seg.classList.toggle("is-lit", value * 5 > i + 0.15));
  };

  root.classList.add("ex-root", "bw-on");
  if (!("IntersectionObserver" in window) || still) {
    root.dataset.inview = "true";
    swing();
    return;
  }
  let swung = false;
  new IntersectionObserver(([entry]) => {
    root.dataset.inview = String(entry.isIntersecting);
    if (entry.isIntersecting && !swung) {
      swung = true;
      setTimeout(swing, 350);
    }
  }, { threshold: 0.12 }).observe(root);
})();
