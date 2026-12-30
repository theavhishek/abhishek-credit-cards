// Axis Bank Cashback review: what the card pays in a statement month and a year.
// Online (card not present, not travel, not excluded): net spends split into 2% up to ₹5,000,
// 5% from ₹5,001 to ₹40,000 (₹1,750 max) and 7% above ₹40,000 (₹2,150 max), ₹4,000 a month in
// all, each band rounded down. Offline and travel (online or offline): 0.75%, no cap, rounded
// down per transaction. Utilities (MCC 4816, 4899, 4900): 0.5%, capped at ₹100 a statement.
// Annual fee ₹1,000 + 18% GST, waived on ₹4 lakh of spends in the card year (rent, wallet loads
// and gift cards don't count). Source: Axis Bank Cashback Credit Card terms (June 2026 PDF),
// product page and the 28 Aug 2026 revision, checked on 31 December 2026.
// SBI Cashback for the comparison note: 5% online, ₹2,000 a statement (its cardholder terms).
(() => {
  const calc = document.querySelector('.rv-calc[data-calc="axis-cashback"]');
  if (!calc) return;

  const inr0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const sign = (value) => (value < 0 ? "−" : "");
  const money = (value) => sign(Math.round(value)) + inr0.format(Math.abs(Math.round(value)));
  const pct = (value) => (Math.round(value * 10000) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + "%";
  const group = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
  const fee = Number(calc.dataset.fee) || 1180;
  const waiverAt = 400000;
  const capAt = 70715; // first online spend that fills the ₹2,150 of the 7% band

  const keys = ["online", "offline", "travel", "bills", "other", "size"];
  const inputs = Object.fromEntries(keys.map((key) => [key, calc.querySelector(`.ec-row[data-key="${key}"] input`)]));
  const results = Object.fromEntries(keys.map((key) => [key, calc.querySelector(`.ec-row[data-key="${key}"] .ec-result`)]));
  const presets = [...calc.querySelectorAll("[data-preset]")];
  const out = (id) => calc.querySelector("#" + id);

  // Rupees as typed: "₹12,500", "1,00,000" and "123.45" are fine; letters, minus signs or a
  // second decimal point are not. Never guess what a bad entry meant.
  const parse = (raw) => {
    const text = String(raw).trim().replace(/^₹\s*/, "").replace(/,/g, "");
    if (!text) return { value: 0, empty: true };
    if (!/^\d+(\.\d{0,2})?$/.test(text)) return { value: 0, error: text.startsWith("-") ? "Can’t be negative." : "Numbers only, like 12,500 or 123.45." };
    const value = Number(text);
    return value > 99999999 ? { value: 0, error: "That’s too large." } : { value };
  };

  // Online bands on the month's net online spend, each rounded down (Axis rounds at category level).
  const bands = (online) => [
    Math.floor(Math.min(online, 5000) * 0.02),
    Math.floor(Math.min(Math.max(online - 5000, 0), 35000) * 0.05),
    Math.floor(Math.min(Math.max(online - 40000, 0) * 0.07, 2150)),
  ];
  // 0.75% rounded down per payment: payments of the usual size, plus one for what's left.
  const base = (total, size) => {
    if (total <= 0) return 0;
    if (size <= 0) return Math.floor(total * 0.0075);
    const whole = Math.floor(total / size);
    return whole * Math.floor(size * 0.0075) + Math.floor((total - whole * size) * 0.0075);
  };
  const sbi = (online) => Math.min(online * 0.05, 2000);

  const fail = (message) => {
    out("ac-answer").dataset.state = "none";
    out("ac-say").textContent = "Check your entries";
    out("ac-why").textContent = message;
    for (const id of ["ac-month", "ac-year", "ac-fee", "ac-net", "ac-return"]) out(id).textContent = "–";
    out("ac-meter").style.setProperty("--fill", "0%");
    out("ac-note").hidden = true;
  };

  const update = () => {
    const parsed = Object.fromEntries(keys.map((key) => [key, parse(inputs[key].value)]));
    let problem = "";
    for (const key of keys) {
      const p = parsed[key];
      inputs[key].setAttribute("aria-invalid", String(Boolean(p.error)));
      results[key].classList.toggle("ac-bad", Boolean(p.error));
      if (p.error) { results[key].textContent = p.error; problem ||= p.error; }
    }
    const v = Object.fromEntries(keys.map((key) => [key, parsed[key].value]));
    const spend = v.online + v.offline + v.travel + v.bills + v.other;
    if (!problem && !spend) problem = "Enter what you spend in a month.";
    if (problem) {
      for (const key of keys) if (!results[key].classList.contains("ac-bad")) results[key].textContent = "";
      return fail(problem);
    }

    const [b1, b2, b3] = bands(v.online);
    const online = b1 + b2 + b3;
    const offline = base(v.offline, v.size);
    const travel = Math.floor(v.travel * 0.0075);
    const bills = Math.min(Math.floor(v.bills * 0.005), 100);
    const month = online + offline + travel + bills;
    const year = month * 12;
    const yearSpend = spend * 12;
    const waived = yearSpend >= waiverAt;
    const net = year - (waived ? 0 : fee);

    results.online.textContent = v.online ? money(online) + " back a month" : "";
    results.offline.textContent = v.offline ? money(offline) + " back a month" : "";
    results.travel.textContent = v.travel ? money(travel) + " back a month" : "";
    results.bills.textContent = v.bills ? money(bills) + " back a month" + (v.bills * 0.005 > 100 ? ", capped" : "") : "";
    results.other.textContent = v.other ? "Counts for the waiver" : "";
    const each = v.size > 0 ? Math.floor(v.size * 0.0075) : 0;
    results.size.textContent = v.size <= 0 ? "" : each ? `${money(each)} each (${pct(each / v.size)})` : "₹0 each";

    out("ac-answer").dataset.state = net > 0 ? "good" : "low";
    out("ac-say").textContent = money(net) + " a year";
    out("ac-why").textContent = net > 0
      ? `${pct(net / yearSpend)} back on ${money(spend)} a month, ${waived ? "with the annual fee waived" : "after the " + money(fee) + " annual fee"}.`
      : `The ${money(fee)} annual fee eats all of the ${money(year)} cashback.`;
    out("ac-month").textContent = money(month);
    out("ac-bands").textContent = `${money(b1)} · ${money(b2)} · ${money(b3)}`;
    out("ac-year").textContent = money(year);
    out("ac-fee").textContent = waived ? "Waived" : "−" + money(fee);
    out("ac-net").textContent = money(net);
    out("ac-return").textContent = pct(net / yearSpend);
    out("ac-meter").style.setProperty("--fill", Math.min(v.online / capAt, 1) * 100 + "%");
    out("ac-meter-label").textContent = v.online >= capAt ? "Online cap reached" : `${money(v.online)} of ${money(capAt)} online`;

    // What's most useful to know next, at most two lines.
    const notes = [];
    if (v.online >= capAt) {
      const over = v.online - capAt;
      notes.push(over >= 100
        ? `You’ve filled the ₹4,000 online cap. The other <strong>${money(over)}</strong> online earns nothing here, so put it on another card.`
        : "You’ve filled the ₹4,000 online cap exactly. Anything more online earns nothing here.");
    } else if (v.online >= 40000) {
      notes.push(`<strong>${money(Math.ceil((capAt - v.online) / 100) * 100)} more online</strong> fills the ₹4,000 cap. Every rupee of it earns 7%.`);
    } else if (v.online >= 5000) {
      notes.push(`<strong>${money(Math.ceil((40001 - v.online) / 100) * 100)} more online</strong> a month opens the 7% band.`);
    } else if (v.online > 0) {
      notes.push("Your first ₹5,000 online earns only 2%. The 5% band starts after that.");
    }
    if (!waived) {
      notes.push(`<strong>${money(Math.ceil((waiverAt - yearSpend) / 12 / 100) * 100)} more a month</strong> in spends waives the ${money(fee)} fee. Rent, wallet loads and gift cards don’t count.`);
    }
    if (v.online > 0 && sbi(v.online) - online >= 1) {
      notes.push(`SBI Cashback would pay <strong>${money(sbi(v.online) - online)} more a month</strong> on this online spend (5%, ₹2,000 cap). Axis pulls ahead above ₹42,143.`);
    }
    const note = out("ac-note");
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
