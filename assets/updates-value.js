/* ==========================================================================
   Update article yearly value calculator (valueCalc: in the frontmatter).
   Monthly spend sliders that earn points per ₹X (and may carry a % fee, such
   as a rent fee), perk sliders counted in uses a year (a capped BOGO, a
   capped monthly cashback), and a fee choice (waived or charged). Shows a
   year's points value, perks, fees and the net, line by line.

   Shared by the browser (window.UpdatesValue) and the Node build (require),
   so the baked HTML and the live view use the same maths.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.UpdatesValue = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var num = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  var inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  function rupees(n) { return (n < 0 ? "−" : "") + inr.format(Math.round(Math.abs(n))); }
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // spends: monthly ₹ per spend row; perks: uses a year per perk row; feeCharged: boolean.
  function results(cfg, spends, perks, feeCharged) {
    var rows = [];
    var points = 0, pointsValue = 0, spendFees = 0, perkValue = 0;
    cfg.spends.forEach(function (s, i) {
      var monthly = spends[i] || 0;
      var pts = Math.floor(monthly / cfg.per) * s.points * 12;
      var value = pts * cfg.pointValue;
      var fee = s.fee ? monthly * s.fee / 100 * (1 + (cfg.gst || 0) / 100) * 12 : 0;
      points += pts; pointsValue += value; spendFees += fee;
      if (monthly > 0) {
        rows.push({ label: s.label, detail: num.format(pts) + " points", amount: value });
        if (fee) rows.push({ label: s.feeLabel || (s.fee + "% fee on " + s.label.toLowerCase()), detail: s.fee + "% + GST", amount: -fee });
      }
    });
    cfg.perks.forEach(function (p, i) {
      var uses = perks[i] || 0;
      var value = uses * p.each;
      perkValue += value;
      if (uses > 0) rows.push({ label: p.label, detail: num.format(uses) + " × " + rupees(p.each), amount: value });
    });
    var feeTotal = cfg.fee ? cfg.fee.amount * (1 + (cfg.gst || 0) / 100) : 0;
    if (cfg.fee) rows.push({ label: cfg.fee.label, detail: feeCharged ? rupees(cfg.fee.amount) + " + GST" : "Waived", amount: feeCharged ? -feeTotal : 0 });
    var net = pointsValue + perkValue - spendFees - (feeCharged ? feeTotal : 0);

    var summary = "Over a year that's <strong>" + rupees(net) + "</strong> net" +
      (points ? ", from " + num.format(points) + " points worth " + rupees(pointsValue) : "") +
      (perkValue ? " and " + rupees(perkValue) + " of perks" : "") + ".";
    var table = '<table class="up-rwd-table up-val-table"><thead><tr><td></td><th scope="col">Detail</th><th scope="col">A year</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><th scope="row">' + esc(r.label) + "</th><td>" + esc(r.detail) + '</td><td class="' + (r.amount < 0 ? "up-rwd-no" : "") + '">' + rupees(r.amount) + "</td></tr>";
      }).join("") +
      '<tr class="up-rwd-total"><th scope="row">Net value</th><td></td><td>' + rupees(net) + "</td></tr></tbody></table>";
    return { net: net, points: points, summary: summary, table: table };
  }

  // Browser: wire every calculator on the page.
  if (typeof document !== "undefined") {
    var init = function () {
      document.querySelectorAll(".up-val[data-val]").forEach(function (box) {
        var cfg = JSON.parse(box.dataset.val);
        var spendInputs = [].slice.call(box.querySelectorAll("input[data-spend]"));
        var perkInputs = [].slice.call(box.querySelectorAll("input[data-perk]"));
        var feeRadios = [].slice.call(box.querySelectorAll("input[name=val-fee]"));
        var summary = box.querySelector(".up-rwd-summary");
        var results_ = box.querySelector(".up-rwd-results");
        var update = function () {
          [].concat(spendInputs, perkInputs).forEach(function (input) {
            var wrap = input.closest(".up-rwd-slider");
            var v = Number(input.value), max = Number(input.max);
            var text = input.dataset.spend != null ? rupees(v) + " a month" : num.format(v) + " " + (input.dataset.unit || "a year");
            wrap.querySelector("output").textContent = text;
            wrap.querySelector(".up-calc-fill").style.inlineSize = (v / max * 100) + "%";
            input.setAttribute("aria-valuetext", text);
          });
          var charged = feeRadios.some(function (r) { return r.checked && r.value === "charged"; });
          var out = results(cfg, spendInputs.map(function (i) { return Number(i.value); }), perkInputs.map(function (i) { return Number(i.value); }), charged);
          summary.innerHTML = out.summary;
          results_.innerHTML = out.table;
        };
        [].concat(spendInputs, perkInputs, feeRadios).forEach(function (i) { i.addEventListener("input", update); i.addEventListener("change", update); });
      });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  return { results: results, rupees: rupees };
});
