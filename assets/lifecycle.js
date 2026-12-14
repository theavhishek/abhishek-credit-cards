/* ==========================================================================
   Lifecycle: one IST-based rule for anything with a start or end date
   (review offer blocks, recap "Coming in" lists, any dated note), so pages
   change state on their own instead of waiting for an edit.

   Shared by the browser (window.Lifecycle) and Node (require), like
   updates-core.js. Dates are always India time (Asia/Kolkata, UTC+05:30):
   "2026-12-31" means the whole of that day in IST; "2026-12-31 18:00" a minute.

   Markup contract
   ----------------
   <el data-life data-starts="…" data-ends="…">     offer or benefit window
       data-life-status="postponed|withdrawn"         set by hand; wins over dates
     → data-state = upcoming | active | ended | postponed | withdrawn

   <el data-life data-life-on="2026-12-15">            a dated event
     → data-state = future | today | past

   Inside either, children with data-life-show="state [state…]" are shown only
   in those states. Nothing is deleted: ended items stay as history.

   <ol data-life-split="#doneList">                    dated events
     li[data-life-on] that are past move to #doneList (its closest
     [data-life-done] wrapper is unhidden; the source list's wrapper is
     hidden if it empties).
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Lifecycle = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var IST_OFFSET_MS = 330 * 60 * 1000;
  var RE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::\d{2})?)?(Z|[+-]\d{2}:\d{2})?$/;
  var MANUAL = { postponed: 1, withdrawn: 1 };

  // "edge" picks the start or the end of a date-only value.
  function toMs(value, edge) {
    var m = RE.exec(String(value || "").trim());
    if (!m) return NaN;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (m[4] == null) {
      var base = Date.UTC(y, mo - 1, d) - IST_OFFSET_MS;
      return edge === "end" ? base + 864e5 - 1 : base;
    }
    // A minute-precision end includes that whole minute (same as updates-core.js).
    var ms = Date.UTC(y, mo - 1, d, +m[4], +m[5]) + (edge === "end" && !m[6] ? 59999 : 0);
    if (!m[6]) return ms - IST_OFFSET_MS;
    if (m[6] === "Z") return ms;
    var sign = m[6][0] === "-" ? -1 : 1, hh = +m[6].slice(1, 3), mm = +m[6].slice(4, 6);
    return ms - sign * (hh * 60 + mm) * 60000;
  }

  function todayIST(now) {
    var d = new Date((now == null ? Date.now() : now) + IST_OFFSET_MS);
    return d.toISOString().slice(0, 10);
  }

  function windowState(item, now) {
    item = item || {};
    now = now == null ? Date.now() : now;
    if (item.status && MANUAL[item.status]) return item.status;
    var end = item.ends ? toMs(item.ends, "end") : NaN;
    if (!isNaN(end) && now > end) return "ended";
    var start = item.starts ? toMs(item.starts, "start") : NaN;
    if (!isNaN(start) && now < start) return "upcoming";
    return "active";
  }

  function dayState(on, now) {
    var day = String(on || "").slice(0, 10), today = todayIST(now);
    if (!RE.test(day)) return "";
    return day < today ? "past" : day === today ? "today" : "future";
  }

  function stateOf(el, now) {
    var d = el.dataset;
    if (d.lifeOn) return dayState(d.lifeOn, now);
    return windowState({ starts: d.starts, ends: d.ends, status: d.lifeStatus }, now);
  }

  function apply(scope, now) {
    scope = scope || document;
    Array.prototype.forEach.call(scope.querySelectorAll("[data-life]"), function (el) {
      var state = stateOf(el, now);
      if (!state) return;
      el.dataset.state = state;
      Array.prototype.forEach.call(el.querySelectorAll("[data-life-show]"), function (child) {
        if (child.closest("[data-life]") !== el) return;
        child.hidden = child.dataset.lifeShow.split(/\s+/).indexOf(state) === -1;
      });
    });
    Array.prototype.forEach.call(scope.querySelectorAll("[data-life-split]"), function (list) {
      var target = scope.querySelector(list.dataset.lifeSplit);
      if (!target) return;
      Array.prototype.forEach.call(list.querySelectorAll(":scope > [data-life-on]"), function (li) {
        if (li.dataset.state === "past") target.appendChild(li);
      });
      // Newest happening first in the done list, soonest first in the open one.
      Array.prototype.slice.call(target.children)
        .sort(function (a, b) { return b.dataset.lifeOn.localeCompare(a.dataset.lifeOn); })
        .forEach(function (li) { target.appendChild(li); });
      var doneWrap = target.closest("[data-life-done]");
      if (doneWrap) doneWrap.hidden = target.children.length === 0;
      var openWrap = list.closest("[data-life-open]");
      if (openWrap) openWrap.hidden = list.children.length === 0;
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { apply(); });
    else apply();
  }

  return { toMs: toMs, todayIST: todayIST, windowState: windowState, dayState: dayState, apply: apply };
});
