// Standard Chartered Simply Cash rewards calculator.
// Rows carry data-points (reward points per ₹150, at ₹0.50 a point), an optional data-fee
// (a % fee charged on that spend, plus 18% GST: the 1% rent fee on MCC 6513), or data-pct with
// data-cap for a capped monthly cashback (Enhanced duty-free: 10%, ₹1,000 a month).
// Checkboxes add the BookMyShow BOGO (up to ₹500 a month) and the ₹2,500 + GST fee when not waived.
// Figures come from SC's Simply Cash terms and MID; points are worked out on the month's total.
(() => {
  const calc = document.querySelector('.rv-calc[data-calc="simplycash"]');
  if (!calc) return;

  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const money = (value) => (value < 0 ? "−" : "") + inr.format(Math.round(Math.abs(value)));
  const group = new Intl.NumberFormat("en-IN");
  const per = Number(calc.dataset.per) || 150;
  const point = Number(calc.dataset.point) || 0.5;
  const gst = Number(calc.dataset.gst) || 0;
  const fee = Number(calc.dataset.fee) || 0;
  const bms = Number(calc.dataset.bms) || 0;

  const rows = [...calc.querySelectorAll(".ec-row")].map((row) => ({
    input: row.querySelector("input"),
    points: row.dataset.points == null ? null : Number(row.dataset.points),
    fee: Number(row.dataset.fee) || 0,
    pct: Number(row.dataset.pct) || 0,
    cap: Number(row.dataset.cap) || 0,
    result: row.querySelector(".ec-result"),
  }));
  const movie = calc.querySelector("#sc-bms");
  const charged = calc.querySelector("#sc-fee");
  const totalEl = calc.querySelector("#sc-total");
  const pointsEl = calc.querySelector("#sc-points");
  const feesEl = calc.querySelector("#sc-fees");
  const bmsEl = calc.querySelector("#sc-bms-amt");
  const yearEl = calc.querySelector("#sc-year");
  const netEl = calc.querySelector("#sc-net");
  const presets = [...calc.querySelectorAll("[data-preset]")];

  const parse = (value) => {
    const n = Number(String(value).replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? Math.min(n, 9999999) : 0;
  };

  const update = () => {
    let points = 0, cashback = 0, fees = 0;
    for (const r of rows) {
      const amount = parse(r.input.value);
      if (r.points != null) {
        const earned = Math.floor(amount / per) * r.points;
        const cost = amount * r.fee / 100 * (1 + gst / 100);
        points += earned;
        fees += cost;
        r.result.innerHTML = amount
          ? `<strong>${group.format(earned)}</strong> points, ${money(earned * point)}` + (cost ? `<br>Fee <strong>${money(-cost)}</strong>` : "")
          : r.points ? `${r.points} point${r.points > 1 ? "s" : ""} per ₹${per}` : "No points";
      } else {
        const back = Math.min(amount * r.pct, r.cap);
        cashback += back;
        r.result.innerHTML = amount
          ? `<strong>${money(back)}</strong> cashback` + (amount * r.pct > r.cap ? ` (cap ${money(r.cap)})` : "")
          : `${r.pct * 100}%, up to ${money(r.cap)}`;
      }
    }
    const film = movie.checked ? bms : 0;
    const monthly = points * point + cashback + film - fees;
    const yearly = monthly * 12;
    const yearFee = charged.checked ? fee * (1 + gst / 100) : 0;

    totalEl.textContent = money(monthly);
    pointsEl.textContent = `${group.format(points)} = ${money(points * point)}`;
    feesEl.textContent = fees ? money(-fees) : "₹0";
    bmsEl.textContent = movie.checked ? money(film) : "Not counted";
    yearEl.textContent = money(yearly);
    netEl.textContent = money(yearly - yearFee);
  };

  const tidy = (input) => {
    const n = parse(input.value);
    input.value = n ? group.format(n) : "";
  };

  for (const r of rows) {
    r.input.addEventListener("input", () => {
      presets.forEach((b) => b.setAttribute("aria-pressed", "false"));
      update();
    });
    r.input.addEventListener("blur", () => tidy(r.input));
  }
  movie.addEventListener("change", update);
  charged.addEventListener("change", update);

  for (const button of presets) {
    button.addEventListener("click", () => {
      const values = button.dataset.preset.split(",").map(Number);
      rows.forEach((r, i) => { r.input.value = values[i] ? group.format(values[i]) : ""; });
      presets.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      update();
    });
  }

  rows.forEach((r) => tidy(r.input));
  update();
})();
