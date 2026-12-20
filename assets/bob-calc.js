// BOBCARD Cashback: cashback calculator for one statement cycle, plus the excluded-MCC checker.
// From BOBCARD's feature terms (16 Nov 2026): 1% base cashback on eligible domestic online,
// domestic offline (POS) and international spends, no cap. Domestic online also gets an
// accelerated 4% (5% in all), capped at ₹1,500 a statement, only with at least 4 transactions in the cycle.
// Forex markup 3.5% + GST on international spends (MITC). Annual plan ₹499 + GST, monthly plan ₹49 + GST.
(() => {
  const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  const money = (value) => inr.format(Math.round(value));
  const signed = (value) => (Math.round(value) < 0 ? `−${money(-value)}` : money(value));
  const group = new Intl.NumberFormat("en-IN");

  const calc = document.querySelector('.rv-calc[data-calc="bobcard"]');
  if (calc) {
    const GST = 1.18;
    const CAP = 1500;
    const ANNUAL = 499 * GST;
    const MONTHLY = 49 * GST * 12;
    const keys = ["online", "offline", "intl"];
    const rows = Object.fromEntries([...calc.querySelectorAll(".ec-row")].map((row) => [row.dataset.key, {
      input: row.querySelector("input"),
      result: row.querySelector(".ec-result"),
    }]));
    const pool = calc.querySelector('.ec-pool[data-pool="extra"]');
    const poolAmt = pool.querySelector(".ec-pool-amt");
    const poolBar = pool.querySelector(".ec-bar span");
    const poolNote = pool.querySelector(".ec-pool-note");
    const four = calc.querySelector("#bc-four");
    const $ = (id) => calc.querySelector("#" + id);
    const presets = [...calc.querySelectorAll("[data-preset]")];
    const parse = (value) => {
      const n = Number(String(value).replace(/[^\d]/g, ""));
      return Number.isFinite(n) ? Math.min(n, 9999999) : 0;
    };

    const update = () => {
      const v = Object.fromEntries(keys.map((k) => [k, parse(rows[k].input.value)]));
      const base = (v.online + v.offline + v.intl) * 0.01;
      const extraRaw = four.checked ? v.online * 0.04 : 0;
      const extra = Math.min(extraRaw, CAP);
      const cashback = base + extra;
      const forex = v.intl * 0.035 * GST;
      const net = cashback - forex;
      const spend = v.online + v.offline + v.intl;

      const onlineShare = extraRaw ? extra / extraRaw : 1;
      rows.online.result.innerHTML = v.online ? `<strong>${money(v.online * 0.01 + v.online * 0.04 * (four.checked ? onlineShare : 0))}</strong> cashback` : "";
      rows.offline.result.innerHTML = v.offline ? `<strong>${money(v.offline * 0.01)}</strong> cashback` : "";
      rows.intl.result.innerHTML = v.intl ? `<strong>${money(v.intl * 0.01)}</strong> cashback, <strong>−${money(forex)}</strong> forex markup` : "";

      poolAmt.innerHTML = `<strong>${money(extra)}</strong> of ${money(CAP)}`;
      poolBar.style.inlineSize = `${Math.min(extra / CAP, 1) * 100}%`;
      pool.dataset.full = String(extraRaw >= CAP && extraRaw > 0);
      if (!four.checked && v.online) poolNote.textContent = "Fewer than 4 transactions: online spend earns only the 1% base.";
      else if (extraRaw > CAP + 0.5) poolNote.textContent = `Cap reached: ${money(extraRaw - CAP)} of the extra 4% is lost. The 1% base keeps going.`;
      else if (extraRaw >= CAP - 0.5) poolNote.textContent = "Cap filled. More online spend this cycle earns 1%.";
      else if (extraRaw > 0) poolNote.textContent = `${money(37500 - v.online)} more online fills the cap.`;
      else poolNote.textContent = "Nothing entered yet.";

      $("bc-total").textContent = signed(net);
      $("bc-cashback").textContent = money(cashback);
      $("bc-rate").textContent = spend ? `${(cashback / spend * 100).toFixed(2)}%` : "0%";
      $("bc-forex").textContent = forex ? `−${money(forex)}` : money(0);
      $("bc-y1").textContent = signed(net * 12 - ANNUAL);
      $("bc-y2").textContent = signed(net * 12 - MONTHLY);

      const verdict = $("bc-verdict");
      if (!spend) { verdict.textContent = "Enter a cycle’s spending to see your cashback."; return; }
      const parts = [];
      if (!four.checked) parts.push("<strong>Make at least 4 transactions in the cycle.</strong> Without them you lose the extra 4% on online spend.");
      if (v.intl) parts.push(`Abroad you pay ${money(forex)} in markup for ${money(v.intl * 0.01)} back, so use a zero-forex card.`);
      if (four.checked && v.online > 37500) parts.push("Online spend above ₹37,500 earns 1% here, so another card may pay more for it.");
      if (!parts.length) parts.push(`About <strong>${money(spend * 12)}</strong> a year on this card. There’s no spend-based fee waiver, so the fee is the same at any spend.`);
      verdict.innerHTML = parts.join(" ");
    };

    const tidy = (input) => { const n = parse(input.value); input.value = n ? group.format(n) : ""; };
    for (const k of keys) {
      rows[k].input.addEventListener("input", () => { presets.forEach((b) => b.setAttribute("aria-pressed", "false")); update(); });
      rows[k].input.addEventListener("blur", () => tidy(rows[k].input));
    }
    four.addEventListener("change", update);
    const apply = (button) => {
      const values = button.dataset.preset.split(",").map(Number);
      keys.forEach((k, i) => { rows[k].input.value = values[i] ? group.format(values[i]) : ""; });
      four.checked = true;
      presets.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      update();
    };
    presets.forEach((button) => button.addEventListener("click", () => apply(button)));
    const start = presets.find((b) => b.getAttribute("aria-pressed") === "true");
    if (start) apply(start); else update();
  }

  // Excluded-MCC checker: Annexure 1 of the feature terms, plus fuel MCCs (fuel earns no cashback).
  const box = document.querySelector("[data-mcc-check]");
  if (!box) return;
  const groups = [
    ["Agriculture", [763, 780, 820, 821, 822, 823, 824, 825]],
    ["Contractors", [1520, 1711, 1731, 1740, 1750, 1761, 1771, 1799]],
    ["Transport, railways, bus and tolls", [4111, 4112, 4131, 4784, 4789]],
    ["Rent", [6513]],
    ["Cleaning, laundry and personal services", [7349, 7211, 7230, 7276, 8111, 8641]],
    ["Government and taxes", [9211, 9222, 9311, 9399, 9402, 9405]],
    ["Education", [8211, 8220, 8241, 8244, 8249, 8299]],
    ["Hospitals and doctors", [8011, 8062]],
    ["Wallet loads", [6539, 6540, 6541, 6542, 6543]],
    ["Supermarkets, convenience and variety stores", [5261, 5331, 5411, 5499]],
    ["Insurance", [5960, 6300]],
    ["Charity", [8398, 8661]],
    ["Fast food", [5814]],
    ["Fuel", [5172, 5541, 5542, 5983]],
  ];
  const lookup = new Map(groups.flatMap(([name, codes]) => codes.map((c) => [c, name])));
  const input = box.querySelector("input");
  const out = box.querySelector("output");
  const check = () => {
    const raw = input.value.replace(/\D/g, "").slice(0, 4);
    if (input.value !== raw) input.value = raw;
    out.dataset.state = "";
    if (raw.length < 4) { out.textContent = "Type a 4-digit MCC, like 5411 or 7311."; return; }
    const name = lookup.get(Number(raw));
    if (name) {
      out.dataset.state = "no";
      out.innerHTML = `<strong>MCC ${raw}: no cashback.</strong> It’s in BOBCARD’s excluded list (${name}).`;
    } else {
      out.dataset.state = "yes";
      out.innerHTML = `<strong>MCC ${raw}: not on the excluded list.</strong> 5% if it’s a domestic online payment of ₹100 or more, 1% offline or abroad. Quasi-cash and the online flag still decide.`;
    }
  };
  input.addEventListener("input", check);
  check();
})();
