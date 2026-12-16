/* Transaction charges tool (/tools/transaction-charges).
   Uses window.TxCore (tx-charges-core.js) and window.TX_CHARGES (tx-charges-data.js).
   Everything runs in the browser; nothing is stored or sent. */
(function () {
  "use strict";
  var Tx = window.TxCore;
  var D = window.TX_CHARGES;
  var form = document.getElementById("txForm");
  if (!Tx || !D || !form) return;

  var $ = function (id) { return document.getElementById(id); };
  var today = Tx.todayIST();
  if (today < D.asOf) today = D.asOf;
  var GENERAL = "__general";
  var bySlug = {};
  D.issuers.forEach(function (i) { bySlug[i.slug] = i; });

  var el = {
    card: $("txCard"), typeHint: $("txTypeHint"), amount: $("txAmount"),
    priorField: $("txPriorField"), prior: $("txPrior"), priorLabel: $("txPriorLabel"), priorHint: $("txPriorHint"),
    logo: $("txLogo"), who: $("txWho"), status: $("txStatus"), big: $("txBig"), bigSub: $("txBigSub"),
    breakdown: $("txBreak"), meter: $("txMeter"), meterFill: $("txMeterFill"), meterMark: $("txMeterMark"), meterText: $("txMeterText"),
    rule: $("txRule"), meta: $("txMeta"), note: $("txNote"), platform: $("txPlatform"), sources: $("txSources"),
    compareAmount: $("txCompareAmount")
  };

  var num = function (s) {
    var n = parseFloat(String(s || "").replace(/[^0-9.]/g, ""));
    return isFinite(n) && n > 0 ? Math.min(n, 1e9) : 0;
  };
  var grouped = function (input) {
    // Keep Indian digit grouping as people type, without moving the caret to the end.
    var raw = input.value;
    var n = raw.replace(/[^0-9.]/g, "");
    if (!n) return;
    var parts = n.split(".");
    var out = Number(parts[0] || 0).toLocaleString("en-IN") + (parts.length > 1 ? "." + parts[1].slice(0, 2) : "");
    if (out === raw) return;
    var fromEnd = raw.length - (input.selectionEnd == null ? raw.length : input.selectionEnd);
    input.value = out;
    var pos = Math.max(0, out.length - fromEnd);
    try { input.setSelectionRange(pos, pos); } catch (e) {}
  };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var fmtDate = function (iso) {
    if (!iso) return "";
    var p = iso.split("-");
    var m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][+p[1] - 1];
    return +p[2] + " " + m + " " + p[0];
  };

  var STATUS = {
    verified: ["Verified", "is-ok"],
    explicit_no_fee: ["No fee", "is-ok"],
    partial_basis: ["Partly clear", "is-warn"],
    no_separate_fee_listed: ["Not listed", ""],
    cap_conflict: ["Sources disagree", "is-warn"],
    future_pending_confirmation: ["Upcoming", ""],
    requires_credit_limit: ["Depends on limit", ""]
  };
  var WHY = {
    not_listed: ["Not listed", "The bank’s fee schedule lists no fee for this. That isn’t the same as no fee."],
    unclear: ["Can’t estimate", "The terms leave out how the fee is worked out, so there’s no number here."],
    needs_list: ["Can’t estimate", "The fee is worked out on each of the month’s payments after the month ends, so it needs your full list of payments. There’s no number here."],
    conflict: ["Can’t estimate", "The bank’s own documents disagree, so there’s no number until that’s settled."],
    upcoming: ["Not started yet", "This rule hasn’t started yet."],
    needs_limit: ["Can’t estimate", "The limit depends on your credit limit."],
    unmapped: ["Not checked", "This card isn’t in the terms checked for this payment type. That isn’t the same as no fee."]
  };

  var state = { bank: "icici", card: GENERAL, type: "wallet" };

  // "Already spent" belongs to one card and one payment type, so each
  // bank + card + type keeps its own figure instead of carrying it over.
  var priors = {};
  var priorKey = function () { return state.bank + "|" + state.card + "|" + state.type; };
  function savePrior() { priors[priorKey()] = el.prior.value; }
  function loadPrior() { el.prior.value = priors[priorKey()] || "0"; }
  var groupHint = $("txGroupHint");
  function hideGroupHint() { if (groupHint) { groupHint.hidden = true; groupHint.textContent = ""; } }

  function currentIssuer() { return bySlug[state.bank] || D.issuers[0]; }

  function fillCards() {
    var iss = currentIssuer();
    var html = '<option value="' + GENERAL + '">' + esc(iss.general_label) + "</option>";
    iss.cards.forEach(function (c) { html += '<option value="' + esc(c) + '">' + esc(c) + "</option>"; });
    el.card.innerHTML = html;
    var keep = iss.cards.indexOf(state.card) >= 0 ? state.card : GENERAL;
    el.card.value = keep;
    state.card = keep;
    el.card.closest(".ce-field").hidden = false;
  }

  function sourceItems(rule, extra) {
    var keys = (rule && rule.sources) || [];
    if (extra) keys = keys.concat(extra);
    var seen = {};
    return keys.filter(function (k) { if (seen[k]) return false; seen[k] = 1; return true; }).map(function (k) {
      var s = D.sources[k];
      if (!s) return "";
      var bits = [];
      if (s.section && s.retrieved) bits.push(s.section);
      if (s.third_party) bits.push("third-party copy of a bank document");
      if (!s.retrieved) bits.push("couldn’t be opened when checked");
      var label = esc(s.retrieved ? s.title : s.title.replace(/\s*\([^)]*\)\s*$/, ""));
      var link = s.retrieved ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>" : label;
      return "<li>" + link + (bits.length ? "<small>" + esc(bits.join(" · ")) + "</small>" : "") + "</li>";
    }).join("");
  }

  function row(label, value, cls) {
    return '<div' + (cls ? ' class="' + cls + '"' : "") + "><dt>" + label + "</dt><dd>" + value + "</dd></div>";
  }

  function render() {
    var iss = currentIssuer();
    var cat = D.categories[state.type];
    var card = state.card === GENERAL ? null : state.card;
    var found = Tx.resolve(D.rules, iss.issuer, card, state.type, today);
    var rule = found.rule;
    var amount = num(el.amount.value);
    var prior = num(el.prior.value);

    el.typeHint.textContent = cat.hint || "";
    el.logo.src = "/assets/bank-logos/" + iss.logo;
    el.who.textContent = iss.name + (card ? " " + card : "") + " · " + cat.label;

    // Earlier payments only matter when the bank adds up a period.
    var agg = rule && Tx.isAggregate(rule) && rule.status !== "explicit_no_fee";
    el.priorField.hidden = !agg;
    if (agg) {
      var pw = Tx.periodWord[rule.period];
      el.priorLabel.textContent = "Already spent on " + cat.plural + " this " + pw;
      el.priorHint.textContent = rule.period === "calendar_month"
        ? "From the 1st of this month, on this card, before this payment."
        : "Since your last statement date, on this card, before this payment.";
    }

    var res = Tx.compute(rule, { amount: amount, prior: agg ? prior : 0, today: today });
    var st = rule ? (STATUS[rule.status] || [rule.status, ""]) : ["Not checked", ""];
    el.status.textContent = st[0];
    el.status.className = "ce-badge " + st[1];

    var slip = $("txSlip");
    slip.dataset.kind = res.kind;
    var rows = "";
    if (res.kind === "fee" || res.kind === "free" || res.kind === "exempt") {
      if (!amount) {
        el.big.textContent = "—";
        el.bigSub.textContent = "Enter the amount you’re about to pay.";
      } else if (res.kind === "exempt") {
        el.big.textContent = "No fee";
        el.bigSub.textContent = "This card is exempt from the " + cat.noun + " fee.";
      } else if (res.kind === "free") {
        el.big.textContent = "₹0";
        el.bigSub.textContent = "No fee on this payment.";
      } else {
        el.big.textContent = Tx.inr(res.total);
        el.bigSub.textContent = res.aggregate && res.crossedNow
          ? "This payment takes you over the limit, so your earlier " + cat.plural + " this " + Tx.periodWord[rule.period] + " are charged too."
          : "Fee with " + res.gstPct + "% GST.";
      }
      if (amount && res.kind !== "exempt") {
        rows += row("Card fee" + (rule.rate_pct != null && rule.fee_basis !== "fixed_transaction" ? " (" + Tx.rateText(rule) + ")" : ""), Tx.inr(res.fee, 2));
        rows += row("GST (" + res.gstPct + "%)", Tx.inr(res.gst, 2));
        rows += row("Total fee", Tx.inr(res.total, 2), "is-strong");
        if (res.aggregate && prior > 0) {
          rows += row("Fee on the whole " + Tx.periodWord[rule.period] + " so far", Tx.inr(Tx.round2(res.periodFee + res.periodGst), 2));
        }
        if (res.capped) rows += row("Cap", "Fee capped at " + Tx.inr(rule.maximum_fee_inr));
        if (res.atMinimum) rows += row("Minimum", "Minimum fee " + Tx.inr(rule.minimum_fee_inr) + " applies");
        rows += row("Payment plus fee", Tx.inr(Tx.round2(amount + res.total), 2));
      }
    } else {
      var why = WHY[res.kind] || WHY.unclear;
      el.big.textContent = why[0];
      el.bigSub.textContent = why[1];
    }
    el.breakdown.innerHTML = rows;
    el.breakdown.hidden = !rows;

    // Meter: how close you are to the limit.
    if (rule && res.limit && (res.kind === "fee" || res.kind === "free")) {
      var span = Math.max(res.limit * 1.5, res.used * 1.05, 1);
      el.meter.hidden = false;
      el.meterFill.style.width = Math.min(100, (res.used / span) * 100) + "%";
      el.meterMark.style.left = Math.min(100, (res.limit / span) * 100) + "%";
      el.meter.dataset.over = res.over ? "1" : "0";
      var where = res.aggregate ? "this " + Tx.periodWord[rule.period] : "in one payment";
      var lim = rule.trigger_operator === "gte" ? "below " + Tx.inr(res.limit) : "up to " + Tx.inr(res.limit);
      el.meterText.innerHTML = res.over
        ? "<b>Over the limit.</b> The fee starts " + (rule.trigger_operator === "gte" ? "at " : "above ") + Tx.inr(res.limit) + " " + where + "."
        : "<b>" + Tx.inr(res.headroom) + " left</b> before the fee starts. Free " + lim + " " + where + ".";
    } else {
      el.meter.hidden = true;
    }

    el.rule.textContent = Tx.sentence(rule, cat);
    var meta = [];
    if (rule) {
      if (rule.card_scope && !(rule.eligible_cards && rule.eligible_cards.length)) meta.push("Applies to: " + rule.card_scope);
      if (rule.mccs && rule.mccs.length) meta.push("Merchant codes: " + rule.mccs.slice(0, 8).join(", ") + (rule.mccs.length > 8 ? " and " + (rule.mccs.length - 8) + " more" : ""));
      if (rule.effective_from) meta.push("In force from " + fmtDate(rule.effective_from));
      if (rule.last_verified) meta.push("Checked " + fmtDate(rule.last_verified));
    }
    el.meta.textContent = meta.join(" · ");
    el.meta.hidden = !meta.length;

    var notes = [];
    if (rule && rule.note) notes.push(rule.note);
    if (found.upcoming && found.upcoming !== rule) notes.push("A change is expected from " + fmtDate(found.upcoming.effective_from) + ": " + Tx.sentence(found.upcoming, cat) + " Not confirmed in the bank’s own document yet.");
    el.note.textContent = notes.join(" ");
    el.note.hidden = !notes.length;

    var plat = (D.platform || []).filter(function (p) { return p.issuer === iss.issuer && p.category === state.type; });
    el.platform.textContent = plat.map(function (p) { return p.text; }).join(" ");
    el.platform.hidden = !plat.length;

    var src = sourceItems(rule, plat.map(function (p) { return p.source; }).filter(Boolean));
    el.sources.innerHTML = src || "<li>No rule checked for this card yet.</li>";
  }

  /* ---------- Comparison table ---------- */
  var cmpType = "wallet";
  function renderCompare() {
    var amount = num(el.compareAmount.value);
    document.querySelectorAll("[data-tx-amount]").forEach(function (n) { n.textContent = amount ? Tx.inr(amount) : "—"; });
    document.querySelectorAll("[data-tx-table]").forEach(function (wrap) {
      wrap.hidden = wrap.getAttribute("data-tx-table") !== cmpType;
    });
    document.querySelectorAll(".tx-table tbody tr[data-rule]").forEach(function (tr) {
      var rule = D.rules[tr.getAttribute("data-rule")];
      var cell = tr.querySelector(".tx-feecell");
      if (!rule || !cell) return;
      var res = Tx.compute(rule, { amount: amount, prior: 0, today: today });
      var html;
      if (!amount) html = '<span class="tx-fee is-na">—</span>';
      else if (res.kind === "fee") html = '<span class="tx-fee">' + Tx.inr(res.total) + "</span>";
      else if (res.kind === "free" || res.kind === "exempt") html = '<span class="tx-fee is-zero">₹0</span>';
      else html = '<span class="tx-fee is-na">' + esc(Tx.REASONS[res.kind]) + "</span>";
      cell.innerHTML = html;
    });
  }

  /* ---------- Wiring ---------- */
  form.addEventListener("change", function (e) {
    var t = e.target;
    if (t.name !== "bank" && t.id !== "txCard" && t.name !== "txType") return;
    savePrior();
    if (t.name === "bank") { state.bank = t.value; fillCards(); }
    if (t.id === "txCard") state.card = t.value;
    if (t.name === "txType") state.type = t.value;
    if (t.name === "bank" || t.id === "txCard") hideGroupHint();
    loadPrior();
    render();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  [el.amount, el.prior].forEach(function (input) {
    input.addEventListener("input", function () { grouped(input); render(); });
  });
  document.querySelectorAll('input[name="txCompareType"]').forEach(function (r) {
    r.addEventListener("change", function () { cmpType = r.value; renderCompare(); });
  });
  el.compareAmount.addEventListener("input", function () { grouped(el.compareAmount); renderCompare(); });

  // Clicking a bank in the table opens it in the calculator.
  document.querySelectorAll(".tx-table tbody tr[data-rule]").forEach(function (tr) {
    var th = tr.querySelector("th");
    if (!th) return;
    var rule = D.rules[tr.getAttribute("data-rule")];
    var iss = D.issuers.filter(function (i) { return i.issuer === rule.issuer; })[0];
    if (!iss) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tx-row-go";
    btn.innerHTML = '<span class="sr-only">Work out ' + esc(iss.name) + " in the calculator</span>";
    btn.addEventListener("click", function () {
      savePrior();
      hideGroupHint();
      state.bank = iss.slug;
      state.type = rule.category;
      var radio = form.querySelector('input[name="bank"][value="' + iss.slug + '"]');
      if (radio) radio.checked = true;
      var tr2 = form.querySelector('input[name="txType"][value="' + rule.category + '"]');
      if (tr2) tr2.checked = true;
      fillCards();
      // Open the row's own rule: a bank-wide row opens the bank's general
      // option; a card group opens its first card that resolves to this rule.
      var c = GENERAL;
      var group = rule.eligible_cards || [];
      if (group.length) {
        c = null;
        for (var i = 0; i < group.length; i++) {
          if (iss.cards.indexOf(group[i]) >= 0 && (Tx.resolve(D.rules, iss.issuer, group[i], rule.category, today).rule || {}).id === rule.id) { c = group[i]; break; }
        }
      }
      if (c) { el.card.value = c; state.card = c; }
      if (c && group.length > 1 && groupHint) {
        groupHint.textContent = "Showing " + c + ", one of " + group.length + " cards with this rule: " + group.join(", ") + ". Pick your own card if it’s a different one.";
        groupHint.hidden = false;
      }
      loadPrior();
      var amt = num(el.compareAmount.value);
      if (amt) el.amount.value = Number(amt).toLocaleString("en-IN");
      render();
      var tool = document.getElementById("tool");
      var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      tool.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      tool.focus({ preventScroll: true });
    });
    th.appendChild(btn);
  });

  // Deep links: /tools/transaction-charges#hdfc or #hdfc-utility
  var hash = (location.hash || "").slice(1).toLowerCase();
  if (hash) {
    var m = hash.split("-");
    if (bySlug[m[0]]) {
      state.bank = m[0];
      var r0 = form.querySelector('input[name="bank"][value="' + m[0] + '"]');
      if (r0) r0.checked = true;
    }
    if (m[1] && D.categories[m[1]]) {
      state.type = m[1];
      var t0 = form.querySelector('input[name="txType"][value="' + m[1] + '"]');
      if (t0) t0.checked = true;
    }
  } else {
    var checked = form.querySelector('input[name="bank"]:checked');
    if (checked) state.bank = checked.value;
  }
  fillCards();
  render();
  renderCompare();
})();
