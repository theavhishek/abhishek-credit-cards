// slice S worth-it calculator: what slice S adds over a plain slice account in a year, minus its fee.
// Monies: 1 per ₹1 on eligible card spends. With slice S, travel booked in the slice app earns 5X,
// UPI autopay 3X and international spends on the Visa card 1X (none without slice S). Monthly monies
// cap: 2 lakh without slice S, 5 lakh with it (slice MITC). Monies are cashed at the picked rate.
// Atoms: 115% of repo with slice S against 100% without, so the extra is 15% of repo on the balance.
// Forex: optional saving of the markup another card would charge (3.5% + 18% GST).
// Figures come from slice's slice S page, credit card MITC and cardmember agreement.
(() => {
  const calc = document.querySelector('.rv-calc[data-calc="slice-s"]');
  if (!calc) return;

  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const money = (value) => (value < 0 ? "−" : "") + inr.format(Math.round(Math.abs(value)));
  const plus = (value) => (value > 0 ? "+" : "") + money(value);
  const group = new Intl.NumberFormat("en-IN");
  const repo = Number(calc.dataset.repo) || 6;
  const extraRate = repo * 0.15 / 100;
  const capBase = Number(calc.dataset.capBase) || 200000;
  const capS = Number(calc.dataset.capS) || 500000;
  const markup = Number(calc.dataset.markup) || 0;

  const field = (key) => calc.querySelector(`.ec-row[data-key="${key}"]`);
  const rows = ["travel", "autopay", "intl", "other", "atom"].map((key) => {
    const row = field(key);
    return { key, input: row.querySelector("input"), result: row.querySelector(".ec-result") };
  });
  const forex = calc.querySelector("#ss-forex");
  const plans = [...calc.querySelectorAll("[data-plan]")];
  const rates = [...calc.querySelectorAll("[data-rate]")];
  const presets = [...calc.querySelectorAll("[data-preset]")];
  const out = (id) => calc.querySelector("#" + id);

  const parse = (value) => {
    const n = Number(String(value).replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? Math.min(n, 99999999) : 0;
  };
  const picked = (buttons, attr) => Number(buttons.find((b) => b.getAttribute("aria-pressed") === "true")?.dataset[attr]) || 0;

  const update = () => {
    const v = Object.fromEntries(rows.map((r) => [r.key, parse(r.input.value)]));
    const rate = picked(rates, "rate") / 100;
    const fee = picked(plans, "plan");

    const without = Math.min(v.travel + v.autopay + v.other, capBase);
    const withS = Math.min(v.travel * 5 + v.autopay * 3 + v.intl + v.other, capS);
    const moniesYear = (withS - without) * 12 * rate;
    const forexYear = forex.checked ? v.intl * 12 * markup / 100 : 0;
    const atomYear = v.atom * extraRate;
    const gain = moniesYear + forexYear + atomYear;
    const net = gain - fee;

    const yr = (x) => `<strong>${plus(x)}</strong> a year`;
    const set = (key, html) => { rows.find((r) => r.key === key).result.innerHTML = html; };
    set("travel", v.travel ? yr(v.travel * 4 * 12 * rate) : "5X, not 1X");
    set("autopay", v.autopay ? yr(v.autopay * 2 * 12 * rate) : "3X, not 1X");
    set("intl", v.intl ? yr(v.intl * 12 * rate + forexYear) : "1X, not 0X");
    set("other", v.other ? (v.travel + v.autopay + v.other > capBase ? "Higher cap counted" : "1X either way") : "1X either way");
    set("atom", v.atom ? yr(atomYear) : `${(repo * 1.15).toFixed(1)}%, not ${repo.toFixed(1)}%`);

    out("ss-gain").textContent = money(gain);
    out("ss-monies").textContent = money(moniesYear);
    out("ss-atom-out").textContent = money(atomYear);
    out("ss-fx").textContent = forex.checked ? money(forexYear) : "Not counted";
    out("ss-fee").textContent = money(-fee);
    const netEl = out("ss-net");
    netEl.textContent = plus(net);
    netEl.dataset.sign = net >= 0 ? "up" : "down";

    const verdict = out("ss-verdict");
    if (net >= 0) {
      verdict.innerHTML = `<strong>Worth it.</strong> You come out ${money(net)} ahead in a year, before tax on the extra interest.`;
    } else {
      const more = Math.ceil(-net / extraRate / 1000) * 1000;
      verdict.innerHTML = `<strong>Not worth it.</strong> You lose ${money(-net)} a year. You’d need about ${money(more)} more in atoms, all year, to break even.`;
    }
    const capped = v.travel * 5 + v.autopay * 3 + v.intl + v.other > capS;
    out("ss-cap").hidden = !capped;
  };

  const tidy = (input) => {
    const n = parse(input.value);
    input.value = n ? group.format(n) : "";
  };
  const press = (buttons, button) => buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));

  for (const r of rows) {
    r.input.addEventListener("input", () => { press(presets, null); update(); });
    r.input.addEventListener("blur", () => tidy(r.input));
  }
  forex.addEventListener("change", update);
  for (const b of plans) b.addEventListener("click", () => { press(plans, b); update(); });
  for (const b of rates) b.addEventListener("click", () => { press(rates, b); update(); });
  for (const button of presets) {
    button.addEventListener("click", () => {
      const values = button.dataset.preset.split(",").map(Number);
      rows.forEach((r, i) => { r.input.value = values[i] ? group.format(values[i]) : ""; });
      press(presets, button);
      update();
    });
  }

  rows.forEach((r) => tidy(r.input));
  update();
})();
