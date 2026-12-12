/* ==========================================================================
   Update article rewards calculator (rewardCalc: in the frontmatter).
   Three sliders (tax/GST, other 5X spends and regular spends in one statement
   cycle) and a redemption choice; shows points before and after a reward
   change side by side: base points, the shared 4X bonus (with its cap and
   minimum-spend rule), the total, its value, the overall return and the
   milestone voucher (a quarterly check, or a fixed line via milestoneText).

   Shared by the browser (window.UpdatesRewards) and the Node build
   (require), so the baked HTML and the live view use the same maths.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.UpdatesRewards = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var num = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  var inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  function rupees(n) { return inr.format(Math.round(n)); }
  function pct(n) { return (Math.round(n * 100) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }) + "%"; }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // One era (before or after the change) for a cycle's spends: tax/GST, other 5X categories
  // (SmartPay, PayZapp, SmartBuy BizDeals) and regular spends. The 4X bonus cap is shared.
  function era(cfg, e, tax, accel, spend) {
    var taxBlocks = Math.floor(tax / e.taxPer);
    var accelBlocks = Math.floor(accel / e.spendPer);
    var taxBase = taxBlocks * e.taxPoints;
    var accelBase = accelBlocks * e.spendPoints;
    var spendBase = Math.floor(spend / e.spendPer) * e.spendPoints;
    var qualifying = (e.taxCountsForMin ? tax : 0) + accel + spend;
    var eligible = qualifying >= cfg.minSpend;
    var bonusFull = (taxBase + accelBase) * (e.multiplier - 1);
    var bonus = eligible ? Math.min(bonusFull, cfg.bonusCap) : 0;
    var total = Math.min(taxBase + accelBase + spendBase + bonus, cfg.totalCap);
    var quarter = ((e.taxCountsForMilestone ? tax : 0) + accel + spend) * 3;
    return {
      eligible: eligible,
      hasAccel: tax + accel > 0,
      short: eligible ? 0 : cfg.minSpend - qualifying,
      taxBase: taxBase,
      otherBase: accelBase + spendBase,
      bonus: bonus,
      capped: eligible && bonusFull > cfg.bonusCap,
      total: total,
      voucher: quarter >= e.milestone,
      voucherShort: quarter >= e.milestone ? 0 : Math.ceil((e.milestone - quarter) / 3),
      label: e.label
    };
  }

  function compute(cfg, tax, accel, spend) {
    return { before: era(cfg, cfg.before, tax, accel, spend), after: era(cfg, cfg.after, tax, accel, spend) };
  }

  function yesNo(ok, text) {
    return '<span class="up-rwd-' + (ok ? "yes" : "no") + '">' + text + "</span>";
  }

  // The results table and the one-line summary, as HTML.
  function results(cfg, tax, accel, spend, value) {
    var r = compute(cfg, tax, accel, spend);
    var all = tax + accel + spend;
    var b = r.before, a = r.after;
    var worth = function (pts) { return rupees(pts * value); };
    var rate = function (x) { return all ? pct(x.total * value / all * 100) : "–"; };
    var fiveX = function (x) {
      if (!x.hasAccel) return "No 5X spends";
      return x.eligible ? yesNo(true, "Yes") : yesNo(false, "No, " + rupees(x.short) + " short");
    };
    var bonus = function (x) { return num.format(x.bonus) + (x.capped ? ' <span class="up-rwd-cap">cap</span>' : ""); };
    var voucher = function (x, e) {
      if (e.milestoneText) return '<span class="up-rwd-rule">' + esc(e.milestoneText) + "</span>";
      var out = x.voucher ? yesNo(true, "Yes, " + rupees(cfg.voucher)) : yesNo(false, "No, " + rupees(x.voucherShort) + " more a month");
      return e.milestoneNote ? out + '<span class="up-rwd-rule">' + esc(e.milestoneNote) + "</span>" : out;
    };
    var row = function (label, fb, fa, cls) {
      return "<tr" + (cls ? ' class="' + cls + '"' : "") + '><th scope="row">' + label + "</th><td>" + fb + "</td><td>" + fa + "</td></tr>";
    };
    var diff = a.total - b.total;
    var summary = diff === 0
      ? "Same points as now: <strong>" + num.format(a.total) + "</strong> a cycle."
      : "From " + esc(a.label.replace(/^From /, "")) + ": <strong>" + num.format(a.total) + " points</strong> a cycle, " +
        '<b class="up-rwd-' + (diff < 0 ? "down" : "up") + '">' + num.format(Math.abs(diff)) + (diff < 0 ? " fewer" : " more") +
        " (" + worth(Math.abs(diff)) + ")</b> than now.";
    var table = '<table class="up-rwd-table">' +
      '<thead><tr><td></td><th scope="col">' + esc(b.label) + '</th><th scope="col">' + esc(a.label) + "</th></tr></thead><tbody>" +
      row("5X unlocked", fiveX(b), fiveX(a)) +
      row("Base points on tax and GST", num.format(b.taxBase), num.format(a.taxBase)) +
      row("Base points on other spends", num.format(b.otherBase), num.format(a.otherBase)) +
      row("4X bonus points (shared cap)", bonus(b), bonus(a)) +
      row("Total points", num.format(b.total), num.format(a.total), "up-rwd-total") +
      row("Worth", worth(b.total), worth(a.total)) +
      row("Return on all spends", rate(b), rate(a)) +
      row("Milestone voucher", voucher(b, cfg.before), voucher(a, cfg.after)) +
      "</tbody></table>";
    return { summary: summary, table: table, diff: diff };
  }

  function mount(box) {
    var cfg = JSON.parse(box.getAttribute("data-rwd"));
    var tax = box.querySelector("#rwd-tax");
    var accel = box.querySelector("#rwd-accel");
    var spend = box.querySelector("#rwd-spend");
    var radios = [].slice.call(box.querySelectorAll("input[name=rwd-value]"));
    var summary = box.querySelector(".up-rwd-summary");
    var tableWrap = box.querySelector(".up-rwd-results");

    function slider(input) {
      var wrap = input.closest(".up-rwd-slider");
      var v = Number(input.value), max = Number(input.max), min = Number(input.min);
      wrap.querySelector("output").textContent = rupees(v);
      wrap.querySelector(".up-calc-fill").style.inlineSize = ((v - min) / (max - min)) * 100 + "%";
      input.setAttribute("aria-valuetext", rupees(v));
    }
    function update() {
      slider(tax); slider(accel); slider(spend);
      var picked = radios.find(function (r) { return r.checked; }) || radios[0];
      var out = results(cfg, Number(tax.value), Number(accel.value), Number(spend.value), Number(picked.value));
      summary.innerHTML = out.summary;
      tableWrap.innerHTML = out.table;
    }
    [tax, accel, spend].forEach(function (i) { i.addEventListener("input", update); });
    radios.forEach(function (r) { r.addEventListener("change", update); });
  }

  if (typeof document !== "undefined") {
    document.querySelectorAll(".up-rwd[data-rwd]").forEach(mount);
  }

  return { compute: compute, results: results, rupees: rupees };
});
