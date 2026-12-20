// HSBC One "Do you reach ₹15 lakh?" balance checker (/bank-accounts/hsbc-one).
// Rules from HSBC's HSBC One terms: deposits count at the quarter's average balance, investments at the
// higher of market value or net purchase value, demat holdings at market value, life insurance at total
// premiums paid. Shortfall charge: data-rate % of the shortfall, capped at data-cap, plus data-gst % GST.
// The market buttons move shares and mutual fund market values; mutual funds never count below cost.
(() => {
  const calc = document.querySelector('.rv-calc[data-calc="hsbc-one"]');
  if (!calc) return;

  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const money = (value) => inr.format(Math.round(value));
  const group = new Intl.NumberFormat("en-IN");
  const trb = Number(calc.dataset.trb) || 1500000;
  const rate = (Number(calc.dataset.rate) || 1) / 100;
  const cap = Number(calc.dataset.cap) || 1500;
  const gst = (Number(calc.dataset.gst) || 0) / 100;

  const rows = [...calc.querySelectorAll(".ec-row")].map((row) => ({
    kind: row.dataset.kind,
    input: row.querySelector("input"),
    result: row.querySelector(".ec-result"),
  }));
  const presets = [...calc.querySelectorAll("[data-preset]")];
  const moves = [...calc.querySelectorAll("[data-move]")];
  const $ = (id) => calc.querySelector(`#${id}`);
  const totalEl = $("ho-total"), barEl = $("ho-bar"), statusEl = $("ho-status"), poolEl = $("ho-pool");
  const shortEl = $("ho-short"), feeEl = $("ho-fee"), roomEl = $("ho-room"), fallEl = $("ho-fall");
  let move = 0;

  const parse = (value) => {
    const n = Number(String(value).replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? Math.min(n, 999999999) : 0;
  };

  const counted = (kind, amount) => {
    if (kind === "demat") return amount * (1 + move / 100);
    if (kind === "fund") return Math.max(amount, amount * (1 + move / 100));
    return amount;
  };

  const update = () => {
    let total = 0, shares = 0;
    for (const r of rows) {
      const amount = parse(r.input.value);
      const value = counted(r.kind, amount);
      total += value;
      if (r.kind === "demat") shares = value;
      if (!amount) { r.result.textContent = "Nothing added"; continue; }
      let note = "";
      if (move && r.kind === "demat") note = `, after a ${move > 0 ? "+" : "−"}${Math.abs(move)}% move`;
      if (move < 0 && r.kind === "fund") note = ", what you paid, as the market is lower";
      if (move > 0 && r.kind === "fund") note = ", market value, as it’s higher";
      r.result.innerHTML = `Counts <strong>${money(value)}</strong>${note}`;
    }
    const short = Math.max(0, trb - total);
    const fee = Math.min(short * rate, cap) * (1 + gst);
    const room = Math.max(0, total - trb);

    totalEl.textContent = money(total);
    barEl.style.inlineSize = `${Math.min(100, (total / trb) * 100)}%`;
    poolEl.dataset.full = String(short === 0);
    statusEl.textContent = short === 0
      ? "You qualify for HSBC One on balance, with the travel and lifestyle benefits."
      : `You’re ${money(short)} short of ₹15 lakh.`;
    shortEl.textContent = money(short);
    feeEl.textContent = short ? `${money(fee)} with GST` : "₹0";
    roomEl.textContent = money(room);
    fallEl.textContent = shares > 0 && short === 0
      ? `${Math.min(100, Math.floor((room / shares) * 1000) / 10)}%`
      : "–";
  };

  const tidy = (input) => {
    const n = parse(input.value);
    input.value = n ? group.format(n) : "";
  };

  const press = (list, active) => list.forEach((b) => b.setAttribute("aria-pressed", String(b === active)));

  for (const r of rows) {
    r.input.addEventListener("input", () => { press(presets, null); update(); });
    r.input.addEventListener("blur", () => tidy(r.input));
  }
  for (const button of presets) {
    button.addEventListener("click", () => {
      const values = button.dataset.preset.split(",").map(Number);
      rows.forEach((r, i) => { r.input.value = values[i] ? group.format(values[i]) : ""; });
      press(presets, button);
      update();
    });
  }
  for (const button of moves) {
    button.addEventListener("click", () => {
      move = Number(button.dataset.move) || 0;
      press(moves, button);
      update();
    });
  }
  update();
})();
