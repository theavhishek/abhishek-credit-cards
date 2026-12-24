// slice S worth-it calculator: what slice S adds over a plain slice account in a year, minus its fee.
// Monies: 1 per ₹1 on eligible card spends. With slice S, travel booked in the slice app earns 5X,
// UPI autopay 3X and international spends on the Visa card 1X (none without slice S). Monthly monies
// cap: 2 lakh without slice S, 5 lakh with it (slice MITC). Monies are cashed at the picked rate.
// Atoms: 115% of repo with slice S against 100% without, so the extra is 15% of repo on the balance.
// Fee: slice's prices already include GST, so nothing is added on top.
// Forex: optional saving of the markup another card would charge (3.5% + 18% GST).
// Figures come from slice's slice S page, credit card MITC and cardmember agreement.
(() => {
  const calc = document.querySelector('.rv-calc[data-calc="slice-s"]');
  if (!calc) return;

  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const money = (value) => (value < 0 ? "−" : "") + inr.format(Math.round(Math.abs(value)));
  const plus = (value) => (Math.round(value) > 0 ? "+" : "") + money(value);
  const group = new Intl.NumberFormat("en-IN");
  const repo = Number(calc.dataset.repo) || 6;
  const extraRate = repo * 0.15 / 100;
  const capBase = Number(calc.dataset.capBase) || 200000;
  const capS = Number(calc.dataset.capS) || 500000;
  const markup = Number(calc.dataset.markup) || 0;

  const rows = ["atom", "travel", "autopay", "intl", "other"].map((key) => ({
    key,
    input: calc.querySelector(`.ec-row[data-key="${key}"] input`),
  }));
  const zeroForex = calc.querySelector("#ss-zero");
  const plans = [...calc.querySelectorAll("[data-plan]")];
  const rates = [...calc.querySelectorAll("[data-rate]")];
  const multiples = [...calc.querySelectorAll("[data-x]")];
  const out = (id) => calc.querySelector("#" + id);

  const parse = (value) => {
    const n = Number(String(value).replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? Math.min(n, 99999999) : 0;
  };
  const line = (key, value) => {
    const row = calc.querySelector(`[data-line="${key}"]`);
    row.querySelector("dd").textContent = plus(value);
    return row;
  };

  const picked = (buttons) => buttons.find((b) => b.getAttribute("aria-pressed") === "true").dataset;

  const update = () => {
    const v = Object.fromEntries(rows.map((r) => [r.key, parse(r.input.value)]));
    const { rate: rateText, note } = picked(rates);
    const ratePct = Number(rateText);
    const rate = ratePct / 100;
    const fee = Number(picked(plans).plan);

    // Each line of the bill, before the monthly monies cap.
    const atom = v.atom * extraRate;
    const travel = v.travel * 4 * 12 * rate;
    const autopay = v.autopay * 2 * 12 * rate;
    const intl = v.intl * 12 * (rate + (zeroForex.checked ? 0 : markup / 100));

    // What the two caps change: slice S lifts the cap, but can also hit its own.
    const without = Math.min(v.travel + v.autopay + v.other, capBase);
    const withS = Math.min(v.travel * 5 + v.autopay * 3 + v.intl + v.other, capS);
    const cap = (withS - without - v.travel * 4 - v.autopay * 2 - v.intl) * 12 * rate;

    // Round the net once, so the answer, the bill and the break-even agree.
    const net = Math.round(atom + travel + autopay + intl + cap - fee);
    const worth = net >= 0;

    line("atom", atom);
    line("travel", travel);
    line("autopay", autopay);
    line("intl", intl);
    line("cap", cap).hidden = Math.round(cap) === 0;
    line("fee", -fee);
    line("net", net);

    for (const el of multiples) el.textContent = `${Number(el.dataset.x) * ratePct}%`;
    out("ss-rate-note").textContent = note;
    out("ss-answer").dataset.sign = worth ? "up" : "down";
    out("ss-say").textContent = worth ? "Yes, worth it" : "No, skip it";
    out("ss-why").textContent = net === 0 ? "You’d just get the fee back." : `You’d ${worth ? "gain" : "lose"} ${money(Math.abs(net))} a year.`;
    const even = out("ss-even");
    even.hidden = worth;
    if (!worth) {
      const more = Math.ceil(-net / extraRate / 1000) * 1000;
      even.innerHTML = `To get the fee back, keep about <strong>${money(more)} more</strong> in atoms all year.`;
    }
  };

  const tidy = (input) => {
    const n = parse(input.value);
    input.value = n ? group.format(n) : "";
  };
  for (const { input } of rows) {
    input.addEventListener("input", update);
    input.addEventListener("blur", () => tidy(input));
  }
  zeroForex.addEventListener("change", update);
  for (const buttons of [plans, rates]) {
    for (const b of buttons) {
      b.addEventListener("click", () => {
        buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === b)));
        update();
      });
    }
  }

  rows.forEach((r) => tidy(r.input));
  update();
})();
