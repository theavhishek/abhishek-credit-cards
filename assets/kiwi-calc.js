// IndusInd Kiwi review: free Kiwi or Kiwi Neon, for a year of payments in the Kiwi app.
// Free Kiwi: 1.5% on Scan & Pay, 0.5% online. Neon: 2% and 0.5%, plus milestones on yearly
// eligible spends (3% at ₹50,000, 4% at ₹1 lakh, 5% at ₹1.5 lakh, each minus what was already
// earned, with one lounge pass each). Kiwis count only whole ₹100s of each payment, regular
// cashback is capped at 1% of the credit limit a month (milestones aren't), and only spends up
// to the credit limit count each month. Neon costs ₹999 + 18% GST. Source: Kiwi's rewards
// terms, Neon terms and help centre, checked on 28 December 2026.
(() => {
  const calc = document.querySelector('.rv-calc[data-calc="kiwi"]');
  if (!calc) return;

  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const money = (value) => (Math.round(value) < 0 ? "−" : "") + inr.format(Math.abs(Math.round(value)));
  const group = new Intl.NumberFormat("en-IN");
  const fee = Number(calc.dataset.fee) || 1178.82;
  const milestones = [[150000, 0.05], [100000, 0.04], [50000, 0.03]];

  const keys = ["qr", "online", "limit", "size"];
  const inputs = Object.fromEntries(keys.map((key) => [key, calc.querySelector(`.ec-row[data-key="${key}"] input`)]));
  const results = Object.fromEntries(keys.map((key) => [key, calc.querySelector(`.ec-row[data-key="${key}"] .ec-result`)]));
  const presets = [...calc.querySelectorAll("[data-preset]")];
  const out = (id) => calc.querySelector("#" + id);

  const parse = (value) => {
    const n = Number(String(value).replace(/[^\d]/g, ""));
    return Number.isFinite(n) ? Math.min(n, 99999999) : 0;
  };

  const update = () => {
    const v = Object.fromEntries(keys.map((key) => [key, parse(inputs[key].value)]));
    const spend = v.qr + v.online;
    // Share of each payment that earns: whole ₹100s only.
    const kept = v.size > 0 ? Math.floor(v.size / 100) * 100 / v.size : 1;
    // Only spends up to the credit limit count in a month.
    const counted = v.limit > 0 && spend > v.limit ? v.limit / spend : 1;
    const cap = v.limit > 0 ? v.limit * 0.01 : Infinity;

    const month = (qrRate) => (v.qr * qrRate + v.online * 0.005) * kept * counted;
    const freeMonth = Math.min(month(0.015), cap);
    const neonMonth = Math.min(month(0.02), cap);
    const free = freeMonth * 12;

    // Neon: milestones on a year of eligible spends, then 2% (or the capped rate) beyond.
    const eligible = 12 * spend * counted;
    const perRupee = eligible > 0 ? (neonMonth * 12) / eligible : 0;
    const reached = milestones.find(([at]) => eligible >= at);
    const neon = reached ? reached[0] * reached[1] + perRupee * (eligible - reached[0]) : neonMonth * 12;
    const lounges = milestones.filter(([at]) => eligible >= at).length;
    const neonNet = neon - fee;
    const gap = Math.round(neonNet) - Math.round(free);

    results.qr.textContent = v.qr ? money(v.qr * 0.015 * kept * counted) + " a month" : "";
    results.online.textContent = v.online ? money(v.online * 0.005 * kept * counted) + " a month" : "";
    results.limit.textContent = v.limit ? "Cap " + money(cap) + " a month" : "";
    results.size.textContent = v.size ? (v.size < 100 ? "Earns nothing" : Math.round(kept * 1000) / 10 + "% of it earns") : "";

    out("kw-free").textContent = money(free);
    out("kw-neon").textContent = money(neon);
    out("kw-neon-net").textContent = money(neonNet);
    out("kw-lounge").textContent = lounges ? lounges + (lounges === 1 ? " visit" : " visits") : "None";

    const neonWins = gap > 0;
    out("kw-answer").dataset.pick = neonWins ? "neon" : "free";
    out("kw-say").textContent = neonWins ? "Get Neon" : "Stay on free Kiwi";
    out("kw-why").textContent = !spend
      ? "Enter your monthly payments."
      : neonWins
        ? `Neon pays ${money(gap)} more a year, after its fee.`
        : gap === 0
          ? "Neon would only pay back its fee."
          : `Neon would leave you ${money(-gap)} worse off a year.`;

    // The most useful thing to know next.
    const note = out("kw-note");
    const hitsCap = v.limit > 0 && month(0.015) > cap;
    if (spend && v.size > 0 && v.size < 100) {
      note.innerHTML = "Payments under ₹100 earn nothing on Kiwi. <strong>Neon’s milestones still count them.</strong>";
    } else if (hitsCap) {
      note.innerHTML = `Your limit caps cashback at <strong>${money(cap)} a month</strong>. A higher limit, or another card for the rest, earns more.`;
    } else if (spend && !reached) {
      const short = 50000 - eligible;
      note.innerHTML = `About <strong>${money(Math.ceil(short / 12 / 100) * 100)} more a month</strong> reaches Neon’s first milestone.`;
    } else if (reached && reached[0] < 150000) {
      const next = milestones.slice().reverse().find(([at]) => at > eligible);
      note.innerHTML = `About <strong>${money(Math.ceil((next[0] - eligible) / 12 / 100) * 100)} more a month</strong> reaches the ${Math.round(next[1] * 100)}% milestone.`;
    } else if (reached && eligible > 160000) {
      note.innerHTML = `Past ₹1.5 lakh, Neon pays 2%. The other <strong>${money(eligible - 150000)}</strong> a year may earn more on another card.`;
    } else {
      note.textContent = "";
    }
    note.hidden = !note.textContent;
  };

  const tidy = (input) => {
    const n = parse(input.value);
    input.value = n ? group.format(n) : "";
  };
  const setPreset = (button) => {
    const values = button.dataset.preset.split(",");
    keys.forEach((key, i) => { inputs[key].value = values[i] || ""; tidy(inputs[key]); });
    presets.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    update();
  };

  for (const key of keys) {
    inputs[key].addEventListener("input", () => {
      presets.forEach((b) => b.setAttribute("aria-pressed", "false"));
      update();
    });
    inputs[key].addEventListener("blur", () => tidy(inputs[key]));
  }
  presets.forEach((b) => b.addEventListener("click", () => setPreset(b)));
  setPreset(presets.find((b) => b.getAttribute("aria-pressed") === "true") || presets[0]);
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
