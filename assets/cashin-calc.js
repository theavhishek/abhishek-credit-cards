// IndusInd Cashin vs Cashin Plus: cashback for one statement cycle on both cards, side by side.
// From IndusInd's product pages (checked 24 Dec 2026): 5% online (e-commerce), 2% UPI Scan & Pay,
// 1% in-store (POS). One total cap a statement cycle: ₹500 on Cashin, ₹1,000 on Cashin Plus.
// Renewal fee (product value charts): Cashin ₹499, waived above ₹2.5 lakh a year; Plus ₹1,499,
// waived at ₹5 lakh in the anniversary year. 18% GST on fees.
// Forex markup: 0% on Plus (product page); Cashin isn't named in the MITC, whose rate for
// "all other cards" is 3.5% + GST. Spends abroad aren't counted for cashback: IndusInd doesn't say.
// Plus extras: 1 domestic lounge visit a quarter after ₹2 lakh in the previous quarter;
// BookMyShow buy-1-get-1 twice a quarter (counted at ₹250 a ticket, like IndusInd's value chart).
(() => {
  const calc = document.querySelector('.rv-calc[data-calc="cashin"]');
  if (!calc) return;
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const money = (value) => inr.format(Math.round(value));
  const signed = (value) => (Math.round(value) < 0 ? `−${money(-value)}` : money(value));
  const group = new Intl.NumberFormat("en-IN");

  const GST = 1.18;
  const RATE = { online: 0.05, upi: 0.02, pos: 0.01 };
  const CARDS = {
    cashin: { cap: 500, fee: 499 * GST, waiver: 250000, forex: 0.035 * GST },
    plus: { cap: 1000, fee: 1499 * GST, waiver: 500000, forex: 0 },
  };
  const MOVIES_YEAR = 2000; // 2 free tickets a quarter at ₹250 each
  const LOUNGE_QUARTER = 200000;
  const keys = ["online", "upi", "pos", "intl"];

  const rows = Object.fromEntries([...calc.querySelectorAll(".ec-row")].map((row) => [row.dataset.key, {
    input: row.querySelector("input"),
    result: row.querySelector(".ec-result"),
  }]));
  const movies = calc.querySelector("#ci-movies");
  const $ = (id) => calc.querySelector("#" + id);
  const presets = [...calc.querySelectorAll("[data-preset]")];
  const pools = Object.fromEntries(["cashin", "plus"].map((k) => {
    const li = calc.querySelector(`.ec-pool[data-pool="${k}"]`);
    return [k, { li, amt: li.querySelector(".ec-pool-amt"), bar: li.querySelector(".ec-bar span"), note: li.querySelector(".ec-pool-note") }];
  }));
  const parse = (value) => {
    const n = Number(String(value).replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? Math.min(n, 9999999) : 0;
  };

  const update = () => {
    const v = Object.fromEntries(keys.map((k) => [k, parse(rows[k].input.value)]));
    const raw = v.online * RATE.online + v.upi * RATE.upi + v.pos * RATE.pos;
    const spendMonth = v.online + v.upi + v.pos + v.intl;
    const spendYear = spendMonth * 12;

    rows.online.result.innerHTML = v.online ? `<strong>${money(v.online * RATE.online)}</strong> before the cap` : "";
    rows.upi.result.innerHTML = v.upi ? `<strong>${money(v.upi * RATE.upi)}</strong> before the cap` : "";
    rows.pos.result.innerHTML = v.pos ? `<strong>${money(v.pos * RATE.pos)}</strong> before the cap` : "";
    rows.intl.result.innerHTML = v.intl ? `Markup: <strong>−${money(v.intl * CARDS.cashin.forex)}</strong> on Cashin, <strong>₹0</strong> on Plus` : "";

    const out = {};
    for (const [k, c] of Object.entries(CARDS)) {
      const cashback = Math.min(raw, c.cap);
      const forex = v.intl * c.forex;
      const waived = k === "cashin" ? spendYear > c.waiver : spendYear >= c.waiver;
      const extras = k === "plus" && movies.checked ? MOVIES_YEAR : 0;
      const year = (cashback - forex) * 12 + extras - (waived ? 0 : c.fee);
      out[k] = { cashback, forex, waived, year };

      $(`ci-${k}`).textContent = money(cashback);
      $(`ci-${k}-year`).textContent = signed(year);
      $(`ci-${k}-fee`).textContent = waived ? "Waived" : `−${money(c.fee)}`;
      const p = pools[k];
      p.amt.innerHTML = `<strong>${money(cashback)}</strong> of ${money(c.cap)}`;
      p.bar.style.inlineSize = `${Math.min(raw / c.cap, 1) * 100}%`;
      p.li.dataset.full = String(raw >= c.cap && raw > 0);
      if (!raw) p.note.textContent = "Nothing entered yet.";
      else if (raw > c.cap + 0.5) p.note.textContent = `Cap reached: ${money(raw - c.cap)} of cashback is lost this cycle.`;
      else if (raw >= c.cap - 0.5) p.note.textContent = "Cap filled. More spend this cycle earns nothing.";
      else p.note.textContent = `${money((c.cap - raw) / RATE.online)} more online fills the cap.`;
    }
    $("ci-plus-extra").textContent = movies.checked ? money(MOVIES_YEAR) : money(0);
    $("ci-lounge").textContent = spendMonth * 3 >= LOUNGE_QUARTER ? "4 a year on Plus" : "None";

    const verdict = $("ci-verdict");
    if (!spendMonth) { verdict.textContent = "Enter a cycle’s spending to compare the two cards."; return; }
    const diff = out.plus.year - out.cashin.year;
    const parts = [];
    if (Math.abs(diff) < 1) parts.push("Both cards come out the same for this spending.");
    else if (diff > 0) parts.push(`<strong>Cashin Plus pays ${money(diff)} more a year</strong> for this spending, after fees.`);
    else parts.push(`<strong>Cashin pays ${money(-diff)} more a year</strong> for this spending, after fees.`);
    if (raw > CARDS.plus.cap) parts.push(`You’d earn ${money(raw)} before the cap, so even Plus leaves ${money(raw - CARDS.plus.cap)} a cycle on the table.`);
    else if (raw > CARDS.cashin.cap) parts.push(`Cashin stops at ₹500 a cycle; Plus keeps all ${money(raw)}.`);
    if (!out.plus.waived) parts.push(`Plus’s fee is waived at ₹5 lakh a year; you’re at ${money(spendYear)}.`);
    verdict.innerHTML = parts.join(" ");
  };

  const tidy = (input) => { const n = parse(input.value); input.value = n ? group.format(n) : ""; };
  for (const k of keys) {
    rows[k].input.addEventListener("input", () => { presets.forEach((b) => b.setAttribute("aria-pressed", "false")); update(); });
    rows[k].input.addEventListener("blur", () => tidy(rows[k].input));
  }
  movies.addEventListener("change", update);
  const apply = (button) => {
    const values = button.dataset.preset.split(",").map(Number);
    keys.forEach((k, i) => { rows[k].input.value = values[i] ? group.format(values[i]) : ""; });
    presets.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    update();
  };
  presets.forEach((button) => button.addEventListener("click", () => apply(button)));
  const start = presets.find((b) => b.getAttribute("aria-pressed") === "true");
  if (start) apply(start); else update();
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
