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

  const inr0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const inr2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sign = (value) => (value < 0 ? "−" : "");
  // Whole rupees for yearly totals; paise when a monthly amount has them.
  const money = (value) => sign(Math.round(value)) + inr0.format(Math.abs(Math.round(value)));
  const exact = (value) => {
    const paise = Math.round(Math.abs(value) * 100);
    return sign(value) + (paise % 100 ? inr2 : inr0).format(paise / 100);
  };
  const pct = (value) => sign(Math.round(value * 10000)) + (Math.abs(Math.round(value * 10000)) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + "%";
  const group = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
  const fee = Number(calc.dataset.fee) || 1178.82;
  const milestones = [[150000, 0.05], [100000, 0.04], [50000, 0.03]];

  const keys = ["qr", "online", "limit", "size"];
  const required = { limit: "Enter your credit limit.", size: "Enter a payment above ₹0." };
  const inputs = Object.fromEntries(keys.map((key) => [key, calc.querySelector(`.ec-row[data-key="${key}"] input`)]));
  const results = Object.fromEntries(keys.map((key) => [key, calc.querySelector(`.ec-row[data-key="${key}"] .ec-result`)]));
  const presets = [...calc.querySelectorAll("[data-preset]")];
  const out = (id) => calc.querySelector("#" + id);

  // Rupees as typed: "₹12,500.00", "1,00,000" and "123.45" are fine; letters, minus signs or a
  // second decimal point are not. Never guess what a bad entry meant.
  const parse = (raw) => {
    const text = String(raw).trim().replace(/^₹\s*/, "").replace(/,/g, "");
    if (!text) return { value: 0, empty: true };
    if (!/^\d+(\.\d{0,2})?$/.test(text)) return { value: 0, error: text.startsWith("-") ? "Can’t be negative." : "Numbers only, like 12,500 or 123.45." };
    const value = Number(text);
    return value > 99999999 ? { value: 0, error: "That’s too large." } : { value };
  };

  // The part of a month's spend that earns: whole ₹100s of each payment, with the spend split
  // into payments of the usual size and one smaller payment for whatever is left over.
  const earning = (total, size) => {
    if (total < 100 || size <= 0) return 0;
    const whole = Math.floor(total / size);
    const left = total - whole * size;
    return whole * Math.floor(size / 100) * 100 + Math.floor(left / 100) * 100;
  };

  const fail = (message) => {
    out("kw-answer").dataset.pick = "none";
    out("kw-say").textContent = "Check your entries";
    out("kw-why").textContent = message;
    for (const id of ["kw-free", "kw-neon", "kw-neon-net", "kw-lounge", "kw-return", "kw-cash"]) out(id).textContent = "–";
    out("kw-note").hidden = true;
  };

  const update = () => {
    const parsed = Object.fromEntries(keys.map((key) => [key, parse(inputs[key].value)]));
    let problem = "";
    for (const key of keys) {
      const p = parsed[key];
      const message = p.error || (required[key] && !p.value ? required[key] : "");
      inputs[key].setAttribute("aria-invalid", String(Boolean(p.error)));
      results[key].classList.toggle("kw-bad", Boolean(message));
      if (message) { results[key].textContent = message; problem ||= message; }
    }
    const v = Object.fromEntries(keys.map((key) => [key, parsed[key].value]));
    const spend = v.qr + v.online;
    if (!problem && !spend) problem = "Enter your monthly payments.";
    if (problem) {
      for (const key of keys) if (!results[key].classList.contains("kw-bad")) results[key].textContent = "";
      return fail(problem);
    }

    // Only spends up to the credit limit count in a month (Neon's terms), so scale both down.
    const counted = spend > v.limit ? v.limit / spend : 1;
    const cap = v.limit * 0.01;
    const qrEarns = earning(v.qr, v.size) * counted;
    const onlineEarns = earning(v.online, v.size) * counted;

    const month = (qrRate) => qrEarns * qrRate + onlineEarns * 0.005;
    const freeMonth = Math.min(month(0.015), cap);
    const neonMonth = Math.min(month(0.02), cap);
    const free = freeMonth * 12;

    // Neon: milestones on a year of eligible spends (each one tops you up to 3%, 4% or 5% of
    // it), and the normal rates keep earning past the last one you reach.
    const yearSpend = 12 * spend;
    const eligible = 12 * spend * counted;
    const perRupee = eligible > 0 ? (neonMonth * 12) / eligible : 0;
    const reached = milestones.find(([at]) => eligible >= at);
    const neon = reached ? reached[0] * reached[1] + perRupee * (eligible - reached[0]) : neonMonth * 12;
    const lounges = milestones.filter(([at]) => eligible >= at).length;
    const neonNet = neon - fee;
    const gap = Math.round(neonNet) - Math.round(free);

    results.qr.textContent = v.qr ? exact(Math.min(qrEarns * 0.015, cap)) + " back a month" : "";
    results.online.textContent = v.online ? exact(onlineEarns * 0.005) + " back a month" : "";
    results.limit.textContent = "Cap " + exact(cap) + " a month";
    results.size.textContent = v.size < 100 ? "Earns nothing" : Math.round((Math.floor(v.size / 100) * 100 / v.size) * 1000) / 10 + "% of each earns";

    out("kw-free").textContent = money(free);
    out("kw-neon").textContent = money(neon);
    out("kw-neon-net").textContent = money(neonNet);
    out("kw-lounge").textContent = lounges ? lounges + (lounges === 1 ? " visit" : " visits") : "None";
    out("kw-return").textContent = `${pct(free / yearSpend)} · ${pct(neonNet / yearSpend)}`;
    // Kiwis go to the bank in blocks of 500 (₹125); assumes none are left over from before.
    const blocks = (amount) => money(Math.max(0, Math.floor(amount / 125) * 125));
    out("kw-cash").textContent = `${blocks(free)} · ${blocks(neon)}`;

    const neonWins = gap > 0;
    out("kw-answer").dataset.pick = neonWins ? "neon" : "free";
    out("kw-say").textContent = neonWins ? "Get Neon" : "Stay on free Kiwi";
    out("kw-why").textContent = neonWins
      ? `Neon pays ${money(gap)} more a year after its fee: ${pct(neonNet / yearSpend)} back, against ${pct(free / yearSpend)} free.`
      : gap === 0
        ? "Neon would only pay back its fee."
        : `Neon would leave you ${money(-gap)} worse off a year.`;

    // What's most useful to know next, at most two lines.
    const notes = [];
    const allSmall = v.size < 100 || (earning(v.qr, v.size) + earning(v.online, v.size) === 0);
    if (allSmall && reached) {
      notes.push("Payments under ₹100 earn no regular cashback. <strong>This counts them towards Neon’s milestones</strong>, going by Kiwi’s definition of eligible spends; Kiwi doesn’t show an example of it.");
    } else if (allSmall) {
      notes.push("Payments under ₹100 earn nothing on Kiwi.");
    }
    const lost = spend - (earning(v.qr, v.size) + earning(v.online, v.size));
    if (!allSmall && lost >= 1) {
      notes.push(`<strong>${exact(lost)} a month</strong> falls outside whole ₹100s and earns nothing.`);
    }
    const capped = month(0.015) > cap;
    if (capped) {
      notes.push(`Your limit caps cashback at <strong>${exact(cap)} a month</strong>. A higher limit, or another card for the rest, earns more.`);
    }
    const next = milestones.slice().reverse().find(([at]) => at > eligible);
    if (next) {
      const most = 12 * v.limit;
      if (next[0] > most) {
        const needed = Math.ceil(next[0] / 12 / 100) * 100;
        notes.push(`Your limit lets at most <strong>${money(most)} a year</strong> count. The ${pct(next[1])} milestone needs a limit of at least ${money(needed)}.`);
      } else {
        const label = next[0] === 50000 ? "Neon’s first milestone" : `the ${pct(next[1])} milestone`;
        notes.push(`About <strong>${money(Math.ceil((next[0] - eligible) / 12 / 100) * 100)} more a month</strong> reaches ${label}.`);
      }
    } else if (eligible > 150000 && !capped) {
      const rest = money(eligible - 150000);
      const after = v.qr && v.online ? "Scan &amp; Pay earns 2% and online 0.5%" : v.qr ? "Scan &amp; Pay keeps earning 2%" : "online payments keep earning 0.5%";
      notes.push(`Past ₹1.5 lakh, ${after}. The other <strong>${rest}</strong> a year may earn more on another card.`);
    }
    const note = out("kw-note");
    note.innerHTML = notes.slice(0, 2).map((n) => `<span>${n}</span>`).join(" ");
    note.hidden = !notes.length;
  };

  const tidy = (input) => {
    const p = parse(input.value);
    if (!p.error && !p.empty) input.value = group.format(p.value);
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
