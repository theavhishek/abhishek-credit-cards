// HDFC PIXEL Times Rush vs Move: reward points + benefits calculator, and the fees tab panels.
// From HDFC Bank's PIXEL Times reward T&C (updated 6 Nov 2026) and the PIXEL MITC (28 Aug 2026):
//   Points per ₹200 (only whole ₹200 multiples count): brand packs Rush 20 / Move 10, SmartBuy 10, RuPay UPI 2, other 2.
//   Monthly caps (calendar month): brand packs 2,000, SmartBuy 2,000, UPI 500 (site FAQ says 2,000: we use the lower),
//   other spends 2,000 (the T&C table says 20,000: we use the lower). 1 point = ₹0.25 in the PayZapp wallet.
//   Movies (both cards): BookMyShow 25% up to ₹350 twice a month, ₹50 F&B once a month, Cinépolis 25% up to ₹100 once a month.
//   ixigo: ₹1,000 off a flight, Rush 4 a year, Move 2 a year (a welcome benefit: not promised on lifetime-free cards).
//   Paid fees incl. 18% GST: Rush ₹1,180, Move ₹590; no joining-fee waiver, renewal waived on ₹1 lakh a year.
// The estimate treats each month's spend as one amount rounded down to ₹200; real points are counted per transaction.
(() => {
  const calc = document.querySelector('.rv-calc[data-calc="pixel"]');
  if (!calc) return;

  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const money = (value) => inr.format(Math.round(value));
  const signed = (value) => (value < 0 ? `−${money(-value)}` : money(value));
  const group = new Intl.NumberFormat("en-IN");
  const pts = (value) => group.format(Math.round(value));

  const POINT = 0.25;
  const WAIVER = 100000;
  const CARDS = {
    rush: { brand: 20, fee: 1180, ixigo: 4000 },
    move: { brand: 10, fee: 590, ixigo: 2000 },
  };
  const RATE = { smartbuy: 10, upi: 2, other: 2 };
  const CAP = { brand: 2000, smartbuy: 2000, upi: 500, other: 2000 };
  const MOVIES = { bms: 700, fnb: 50, cine: 100 };

  const rows = Object.fromEntries([...calc.querySelectorAll(".ec-row")].map((row) => [row.dataset.key, {
    input: row.querySelector("input"),
    result: row.querySelector(".ec-result"),
  }]));
  const pools = Object.fromEntries([...calc.querySelectorAll(".ec-pool")].map((el) => [el.dataset.pool, {
    cap: Number(el.dataset.cap),
    amt: el.querySelector(".ec-pool-amt"),
    bar: el.querySelector(".ec-bar span"),
    note: el.querySelector(".ec-pool-note"),
    el,
  }]));
  const $ = (id) => calc.querySelector("#" + id);
  const out = {
    rush: { total: $("px-rush"), month: $("px-rush-month"), y1: $("px-rush-y1"), y2: $("px-rush-y2") },
    move: { total: $("px-move"), month: $("px-move-month"), y1: $("px-move-y1"), y2: $("px-move-y2") },
  };
  const checks = { bms: $("px-bms"), fnb: $("px-fnb"), cine: $("px-cine"), ixigo: $("px-ixigo") };
  const verdictEl = $("px-verdict");
  const presets = [...calc.querySelectorAll("[data-preset]")];
  const prices = [...calc.querySelectorAll("[data-price]")];
  const paid = () => prices.some((b) => b.dataset.price === "paid" && b.getAttribute("aria-pressed") === "true");

  const parse = (value) => {
    const n = Number(String(value).replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? Math.min(n, 9999999) : 0;
  };
  const steps = (spend) => Math.floor(spend / 200);
  const setPool = (p, earned) => {
    const used = Math.min(earned, p.cap);
    const lost = earned - used;
    p.amt.innerHTML = `<strong>${pts(used)}</strong> of ${pts(p.cap)} points`;
    p.bar.style.inlineSize = `${Math.min(earned / p.cap, 1) * 100}%`;
    p.el.dataset.full = String(earned >= p.cap && earned > 0);
    p.note.textContent = lost > 0 ? `Cap reached: ${pts(lost)} more points are lost each month.`
      : earned > 0 ? `${pts(p.cap - used)} points left before the cap.` : "Nothing entered yet.";
    return used;
  };

  const update = () => {
    const brands = parse(rows.brands.input.value);
    const smartbuy = parse(rows.smartbuy.input.value);
    const upi = parse(rows.upi.input.value);
    const other = parse(rows.other.input.value);

    rows.brands.result.innerHTML = brands ? `<strong>${pts(steps(brands) * 20)}</strong> / <strong>${pts(steps(brands) * 10)}</strong>` : "20 / 10";
    rows.smartbuy.result.innerHTML = smartbuy ? `<strong>${pts(steps(smartbuy) * RATE.smartbuy)}</strong> on both` : "10 on both";
    rows.upi.result.innerHTML = upi ? `<strong>${pts(steps(upi) * RATE.upi)}</strong> on both` : "2 on both";
    rows.other.result.innerHTML = other ? `<strong>${pts(Math.min(steps(other) * RATE.other, CAP.other))}</strong> on both` : "2 on both";

    const rushBrand = setPool(pools.rush, steps(brands) * CARDS.rush.brand);
    const moveBrand = setPool(pools.move, steps(brands) * CARDS.move.brand);
    const sbPts = setPool(pools.smartbuy, steps(smartbuy) * RATE.smartbuy);
    const upiPts = setPool(pools.upi, steps(upi) * RATE.upi);
    const otherPts = Math.min(steps(other) * RATE.other, CAP.other);

    const movies = (checks.bms.checked ? MOVIES.bms : 0) + (checks.fnb.checked ? MOVIES.fnb : 0) + (checks.cine.checked ? MOVIES.cine : 0);
    const yearSpend = (brands + smartbuy + upi + other) * 12;
    const isPaid = paid();

    const result = {};
    for (const [key, card] of Object.entries(CARDS)) {
      const points = (key === "rush" ? rushBrand : moveBrand) + sbPts + upiPts + otherPts;
      const month = points * POINT + movies;
      const year = month * 12 + (checks.ixigo.checked ? card.ixigo : 0);
      const y1 = year - (isPaid ? card.fee : 0);
      const y2 = year - (isPaid && yearSpend < WAIVER ? card.fee : 0);
      out[key].total.textContent = pts(points);
      out[key].month.textContent = money(month);
      out[key].y1.textContent = signed(y1);
      out[key].y2.textContent = signed(y2);
      result[key] = { y1, y2 };
    }

    if (!yearSpend && !movies) {
      verdictEl.textContent = "Enter your monthly spends to compare the two cards.";
      return;
    }
    const diff = result.rush.y2 - result.move.y2;
    const lead = Math.abs(diff) < 1 ? "<strong>It’s a tie</strong> on these numbers: past ₹40,000 of brand spend both cards hit the same cap."
      : diff > 0 ? `<strong>Rush pays ${money(diff)} more a year</strong>${isPaid ? " from year two, after fees" : ""}.`
        : `<strong>Move pays ${money(-diff)} more a year</strong>${isPaid ? " from year two, after fees" : ""}.`;
    const note = !isPaid ? "Lifetime free: no fee on either card."
      : yearSpend >= WAIVER ? "Your yearly spend waives the renewal fee on both."
        : `${money(WAIVER - yearSpend)} more spend a year would waive the renewal fee.`;
    verdictEl.innerHTML = `${lead} ${note}`;
  };

  const tidy = (input) => {
    const n = parse(input.value);
    input.value = n ? group.format(n) : "";
  };
  const clearPresets = () => presets.forEach((b) => b.setAttribute("aria-pressed", "false"));

  for (const r of Object.values(rows)) {
    r.input.addEventListener("input", () => { clearPresets(); update(); });
    r.input.addEventListener("blur", () => tidy(r.input));
  }
  Object.values(checks).forEach((box) => box.addEventListener("change", update));

  const order = ["brands", "smartbuy", "upi", "other"];
  for (const button of presets) {
    button.addEventListener("click", () => {
      const values = button.dataset.preset.split(",").map(Number);
      order.forEach((key, i) => { rows[key].input.value = values[i] ? group.format(values[i]) : ""; });
      presets.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      update();
    });
  }
  for (const button of prices) {
    button.addEventListener("click", () => {
      prices.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      update();
    });
  }

  Object.values(rows).forEach((r) => tidy(r.input));
  update();
})();

// Fees: one panel at a time once the script runs; without it, all panels show in full.
(() => {
  const section = document.querySelector(".rv-fees");
  if (!section) return;
  const buttons = [...section.querySelectorAll(".jl-tabs button[data-panel]")];
  const panels = [...section.querySelectorAll("[data-fee-panel]")];
  const show = (id) => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.panel === id)));
    panels.forEach((p) => { p.hidden = p.id !== id; });
  };
  buttons.forEach((b) => b.addEventListener("click", () => show(b.dataset.panel)));
  section.classList.add("is-tabbed");
  show(buttons.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset.panel || panels[0].id);
})();
