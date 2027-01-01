/* ==========================================================================
   Axis transfer calculator inside an update article (transferCalc: axis in
   the frontmatter, {{transfer-calc}} in the body). A small version of
   /calculator/axis-transfer-ratios: card, partner and points in, partner miles
   out, with what the same points got before 1 January 2027 on the two cards
   Axis revised. Data: assets/axis-transfer-data.js (window.AXIS_TRANSFER).

   Shared by the browser (window.UpdatesAxis) and the Node build (require),
   so the baked HTML and the live view use the same maths and wording.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.UpdatesAxis = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var num = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  var fmt = function (n) { return num.format(Math.round(n)); };
  var split = function (r) { return r.split(":").map(Number); };
  var convert = function (pts, r) { var ab = split(r); return Math.floor((pts * ab[1]) / ab[0]); };
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };

  // Everything the result line shows, for one card, partner and points figure.
  function result(D, cardKey, partnerId, pts) {
    var card = D.cards.filter(function (c) { return c.key === cardKey; })[0] || D.cards[0];
    var partner = D.partners.filter(function (p) { return p.id === partnerId; })[0] || D.partners[0];
    var cur = D.currency[card.cur];
    var r = partner.r[card.key];
    var ab = split(r);
    var got = convert(pts, r);
    var why;
    var was = card.revised && partner.was && partner.was[card.key];
    if (pts > 0 && pts < cur.min) {
      why = "Axis needs at least " + fmt(cur.min) + " " + cur.name + " in one transfer.";
    } else if (was) {
      var before = convert(pts, was);
      var drop = before > 0 ? Math.round(((before - got) / before) * 100) : 0;
      why = "Before 1 Jan 2027 it was " + was.replace(":", " : ") + ", so the same points got " + fmt(before) + ". That’s " + drop + "% fewer.";
    } else if (card.revised && !partner.wasUnknown) {
      why = partner.name + " was already " + ab[0] + " : " + ab[1] + " on " + card.name + " before 1 Jan 2027.";
    } else {
      why = "Ratio " + ab[0] + " : " + ab[1] + " from 1 Jan 2027.";
    }
    return {
      got: got,
      gotText: fmt(got),
      unit: partner.name + " miles or points",
      why: why,
      low: pts > 0 && pts < cur.min,
      pointsLabel: cur.name + " to transfer",
      href: "/calculator/axis-transfer-ratios?card=" + card.key + "&partner=" + partner.id + "&points=" + Math.max(0, Math.floor(pts)),
    };
  }

  function mount(root) {
    var D = typeof window !== "undefined" && window.AXIS_TRANSFER;
    if (!D) return;
    var card = root.querySelector("[data-axt-card]");
    var partner = root.querySelector("[data-axt-partner]");
    var points = root.querySelector("[data-axt-points]");
    var total = root.querySelector("[data-axt-total]");
    var unit = root.querySelector("[data-axt-unit]");
    var why = root.querySelector("[data-axt-why]");
    var label = root.querySelector("[data-axt-label]");
    var more = root.querySelector("[data-axt-more]");
    var typed = false;
    var DEFAULT = { er: 100000, em: 20000 };
    var read = function () { var n = Number(String(points.value).replace(/[^\d]/g, "")); return Number.isFinite(n) ? n : 0; };

    function update() {
      var out = result(D, card.value, partner.value, read());
      total.textContent = out.gotText;
      unit.textContent = out.unit;
      why.textContent = out.why;
      label.textContent = out.pointsLabel;
      more.setAttribute("href", out.href);
      root.toggleAttribute("data-out", out.low);
    }
    card.addEventListener("change", function () {
      if (!typed) {
        var c = D.cards.filter(function (x) { return x.key === card.value; })[0];
        if (c) points.value = fmt(DEFAULT[c.cur]);
      }
      update();
    });
    partner.addEventListener("change", update);
    points.addEventListener("input", function () {
      typed = true;
      var caret = points.value.length - points.selectionStart;
      var n = read();
      points.value = points.value.trim() === "" ? "" : fmt(n);
      var pos = Math.max(0, points.value.length - caret);
      try { points.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
      update();
    });
    update();
  }

  if (typeof document !== "undefined") {
    document.querySelectorAll(".up-axt[data-axt]").forEach(mount);
  }

  return { result: result, esc: esc, fmt: fmt };
});
