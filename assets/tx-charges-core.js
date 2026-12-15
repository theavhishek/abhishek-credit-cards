/* ==========================================================================
   Transaction charges engine (/tools/transaction-charges)
   Shared by the browser (window.TxCore) and Node (build + tests), like
   updates-core.js. Works on the compiled data in assets/tx-charges-data.js
   (window.TX_CHARGES), which scripts/tx-charges/build.mjs makes from
   data/transaction-charges/*.json.

   Rules it follows (from the dataset's implementation notes):
   - A missing rule, "no separate fee listed" or a null rate is never zero.
     Zero only for explicit_no_fee (a documented exemption or removal).
   - A card-specific rule beats the bank-wide one. A card the data doesn't
     place gets "not checked for this card", never another group's rule.
   - gt is strictly greater, gte greater or equal, all = every payment.
   - full_transaction: fee on each payment; full_aggregate: on the whole
     period total once it crosses; excess: only on the part above the limit.
   - Minimum and cap apply to the fee before GST. GST only on the fee.
   - Rules with calculator_enabled false, or a future start date, never
     produce a number.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TxCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var IST_OFFSET_MS = 330 * 60 * 1000;
  function todayIST(now) {
    var d = new Date((now == null ? Date.now() : +now) + IST_OFFSET_MS);
    return d.toISOString().slice(0, 10);
  }

  var round2 = function (n) { return Math.round((n + Number.EPSILON) * 100) / 100; };

  var AGG = { billing_cycle: 1, calendar_month: 1 };
  var NO_NUMBER = {
    no_separate_fee_listed: "not_listed",
    partial_basis: "unclear",
    cap_conflict: "conflict",
    future_pending_confirmation: "upcoming",
    requires_credit_limit: "needs_limit"
  };

  function triggered(rule, x) {
    if (!(x > 0)) return false;
    var t = rule.threshold_inr || 0;
    if (rule.trigger_operator === "all") return true;
    if (rule.trigger_operator === "gte") return x >= t;
    if (rule.trigger_operator === "gt") return x > t;
    return false;
  }

  function clampFee(rule, fee) {
    if (rule.minimum_fee_inr != null && fee < rule.minimum_fee_inr) fee = rule.minimum_fee_inr;
    if (rule.maximum_fee_inr != null && fee > rule.maximum_fee_inr) fee = rule.maximum_fee_inr;
    return fee;
  }

  /* Fee (before GST) for one payment-sized base, or a whole period total. */
  function feeOn(rule, base) {
    if (!triggered(rule, base)) return 0;
    if (rule.fee_basis === "fixed_transaction") return rule.fixed_fee_inr || 0;
    var chargeable = rule.fee_basis === "excess" ? Math.max(0, base - (rule.threshold_inr || 0)) : base;
    if (!(chargeable > 0)) return 0;
    return clampFee(rule, chargeable * (rule.rate_pct || 0) / 100);
  }

  function isAggregate(rule) { return !!(rule && AGG[rule.period]); }

  /* Can this rule give a number today? Returns null if yes, else a reason key. */
  function blocker(rule, today) {
    if (!rule) return "unmapped";
    if (rule.status === "explicit_no_fee") return null;
    if (NO_NUMBER[rule.status]) return NO_NUMBER[rule.status];
    if (rule.effective_from && today && rule.effective_from > today) return "upcoming";
    if (prevMonth(rule)) return "needs_list";
    if (!rule.calculator_enabled) return "unclear";
    if (rule.period === "hybrid" || rule.period === "unknown") return "unclear";
    var ok = { full_transaction: 1, full_aggregate: 1, excess: 1, fixed_transaction: 1 };
    if (!ok[rule.fee_basis]) return "unclear";
    if (rule.maximum_fee_scope === "transaction" && isAggregate(rule) && rule.fee_basis !== "excess" && rule.maximum_fee_inr != null) return "unclear";
    return null;
  }

  /*
   * compute(rule, { amount, prior, today })
   *   amount: this payment; prior: same-category spend already in this period
   *   (ignored for per-payment rules).
   * Returns { kind, fee, gst, total, ... } where kind is
   *   "fee" | "free" (below the limit) | "exempt" | a blocker key.
   */
  function compute(rule, input) {
    input = input || {};
    var amount = Math.max(0, +input.amount || 0);
    var prior = Math.max(0, +input.prior || 0);
    var why = blocker(rule, input.today);
    if (why) return { kind: why, fee: null, gst: null, total: null };
    if (rule.status === "explicit_no_fee") return { kind: "exempt", fee: 0, gst: 0, total: 0 };

    var gstPct = rule.gst_pct == null ? 18 : rule.gst_pct;
    var out = { aggregate: isAggregate(rule), gstPct: gstPct };
    var fee;
    if (out.aggregate) {
      var before = feeOn(rule, prior);
      var after = feeOn(rule, prior + amount);
      fee = after - before;
      out.periodTotal = prior + amount;
      out.periodFee = round2(after);
      out.priorFee = round2(before);
      out.periodGst = round2(after * gstPct / 100);
      out.crossedNow = rule.fee_basis !== "excess" && before === 0 && after > 0 && prior > 0;
    } else {
      fee = feeOn(rule, amount);
    }
    fee = round2(fee);
    out.fee = fee;
    out.gst = round2(fee * gstPct / 100);
    out.total = round2(fee + out.gst);
    out.kind = fee > 0 ? "fee" : "free";
    out.capped = rule.maximum_fee_inr != null && fee > 0 && Math.abs((out.aggregate ? out.periodFee : fee) - rule.maximum_fee_inr) < 0.005;
    out.atMinimum = rule.minimum_fee_inr != null && fee > 0 && Math.abs(fee - rule.minimum_fee_inr) < 0.005;
    // Headroom: how much more can go through before the fee starts.
    if (rule.trigger_operator !== "all" && rule.threshold_inr) {
      var t = rule.threshold_inr;
      var maxFree = rule.trigger_operator === "gte" ? t - 1 : t; // whole rupees
      var used = out.aggregate ? prior + amount : amount;
      out.limit = t;
      out.used = used;
      out.maxFree = maxFree;
      out.headroom = Math.max(0, maxFree - used);
      out.over = used > maxFree;
    }
    return out;
  }

  /* Picks the rule for a bank, a card (null = the bank's general cards) and a category. */
  function resolve(rules, issuer, card, category, today) {
    var list = [];
    for (var id in rules) {
      var r = rules[id];
      if (r.issuer === issuer && r.category === category) list.push(r);
    }
    // Rules that haven't started yet never win over current ones.
    var current = list.filter(function (r) { return !(r.effective_from && today && r.effective_from > today) && r.status !== "future_pending_confirmation"; });
    var upcoming = list.filter(function (r) { return current.indexOf(r) < 0; });
    var pick = function (pool) {
      if (card) {
        for (var i = 0; i < pool.length; i++) if ((pool[i].eligible_cards || []).indexOf(card) >= 0) return pool[i];
      }
      for (var j = 0; j < pool.length; j++) {
        var g = pool[j];
        if ((g.eligible_cards || []).length) continue;
        if (card && (g.excluded_cards || []).indexOf(card) >= 0) continue;
        return g;
      }
      return null;
    };
    return { rule: pick(current), upcoming: pick(upcoming) };
  }

  /* ---------- Words ---------- */
  var inr = function (n, dp) {
    if (n == null || isNaN(n)) return "";
    var opts = dp ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 };
    if (dp == null) opts = Math.round(n) === n ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    return "₹" + Number(n).toLocaleString("en-IN", opts);
  };
  var short = function (n) {
    if (n >= 100000 && n % 100000 === 0) return "₹" + (n / 100000) + " lakh";
    return inr(n);
  };
  var periodWord = { billing_cycle: "billing cycle", calendar_month: "calendar month" };

  function rateText(rule) {
    if (rule.fee_basis === "fixed_transaction") return inr(rule.fixed_fee_inr) + " flat";
    if (rule.rate_pct == null) return "";
    return (+rule.rate_pct) + "%";
  }

  /* YES Bank style: a completed calendar month's total decides the fee on that month's payments. */
  function prevMonth(rule) {
    return (rule.calculator_requirements || []).indexOf("transaction_amounts_in_previous_calendar_month") !== -1;
  }

  /* Short "when" line, e.g. "Over ₹10,000 a billing cycle". */
  function whenText(rule) {
    if (rule.status === "explicit_no_fee") return "Never";
    if (rule.trigger_operator === "all") return "Every payment";
    if (!rule.trigger_operator || rule.threshold_inr == null) return "Not stated";
    var lead = rule.trigger_operator === "gte" ? short(rule.threshold_inr) + " or more" : "Over " + short(rule.threshold_inr);
    if (rule.period === "transaction") return lead + " in one payment";
    if (prevMonth(rule)) return lead + " in the previous calendar month";
    if (periodWord[rule.period]) return lead + " a " + periodWord[rule.period];
    if (rule.conditions && rule.conditions.length) {
      return rule.conditions.map(function (c) {
        var w = c.period === "transaction" ? "in one payment" : c.period === "calendar_month" ? "a calendar month" : "a month";
        return (c.operator === "gte" ? short(c.threshold_inr) + " or more " : "Over " + short(c.threshold_inr) + " ") + w;
      }).join(", or ");
    }
    return lead;
  }

  function basisText(rule) {
    switch (rule.fee_basis) {
      case "full_transaction": return "The whole payment";
      case "fixed_transaction": return "Each payment";
      case "full_aggregate": return "Everything in the period";
      case "excess": return "Only the part above the limit";
      case "full_aggregate_per_transaction_cap": return "Each payment in that month";
      case "none": return "—";
      default: return "Not stated";
    }
  }

  function capText(rule) {
    var parts = [];
    if (rule.minimum_fee_inr != null) parts.push("Min " + inr(rule.minimum_fee_inr));
    if (rule.maximum_fee_inr != null) parts.push("Max " + inr(rule.maximum_fee_inr) + (rule.maximum_fee_scope === "calendar_month" ? " a month" : rule.maximum_fee_scope === "transaction" ? " a payment" : ""));
    return parts.join(" · ");
  }

  /* One plain sentence for a rule. noun = "wallet load", plural = "wallet loads". */
  function sentence(rule, cat) {
    var plural = (cat && cat.plural) || "these payments";
    var noun = (cat && cat.noun) || "payment";
    if (!rule) return "We haven’t checked this card’s terms for " + plural + ". That isn’t the same as no fee.";
    if (rule.status === "explicit_no_fee") return "No fee on " + plural + " for this card. The bank’s terms say so.";
    if (rule.status === "no_separate_fee_listed") return "No fee for " + plural + " is listed in the bank’s fee schedule. That isn’t a promise of zero: check your card’s own terms and the payment screen.";
    var rate = rateText(rule);
    var t = rule.threshold_inr;
    var cap = rule.maximum_fee_inr != null ? " The fee is capped at " + inr(rule.maximum_fee_inr) + (rule.maximum_fee_scope === "calendar_month" ? " a month." : " a payment.") : "";
    var min = rule.minimum_fee_inr != null ? " Minimum fee " + inr(rule.minimum_fee_inr) + "." : "";
    var gt = rule.trigger_operator === "gte" ? short(t) + " or more" : "more than " + short(t);
    var s;
    if (rule.trigger_operator === "all") {
      s = rule.fee_basis === "fixed_transaction" ? rate + " on every " + noun + "." : rate + " on every " + noun + ", whatever the amount.";
    } else if (rule.period === "transaction") {
      s = rate + " of the whole payment when a single " + noun + " is " + gt + ".";
    } else if (periodWord[rule.period]) {
      var pw = periodWord[rule.period];
      if (rule.fee_basis === "excess") s = rate + " on the part above " + short(t) + " once your " + plural + " in a " + pw + " add up to " + gt + ".";
      else if (rule.fee_basis === "full_aggregate_per_transaction_cap") s = rate + " on each of a calendar month’s " + plural + " once that month’s total is " + gt + ". The fee is worked out after the month ends.";
      else if (rule.fee_basis === "full_aggregate") s = rate + " on all your " + plural + " in the " + pw + " once they add up to " + gt + ", not just the part above it.";
      else s = rate + " once your " + plural + " in a " + pw + " add up to " + gt + ".";
    } else {
      s = rate + " when " + whenText(rule).toLowerCase() + ".";
    }
    return s + min + cap;
  }

  var REASONS = {
    not_listed: "Not listed",
    unclear: "Can’t estimate",
    needs_list: "Can’t estimate",
    conflict: "Sources disagree",
    upcoming: "Not started yet",
    needs_limit: "Needs your credit limit",
    unmapped: "Not checked for this card"
  };

  return {
    todayIST: todayIST,
    triggered: triggered,
    feeOn: feeOn,
    compute: compute,
    resolve: resolve,
    blocker: blocker,
    isAggregate: isAggregate,
    sentence: sentence,
    whenText: whenText,
    basisText: basisText,
    capText: capText,
    rateText: rateText,
    inr: inr,
    short: short,
    periodWord: periodWord,
    REASONS: REASONS,
    round2: round2
  };
});
