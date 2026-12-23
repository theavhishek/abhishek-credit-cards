/* ==========================================================================
   Holiday snow (Dec 2026): a light snowfall drawn on one fixed canvas that
   sits BEHIND page content (z-index -1), so flakes show only on the bare page
   background and never cover cards, text boxes or buttons. Flakes are pale
   blue-grey in day mode and white at night. No pointer events, pauses when
   the tab is hidden, skipped for prefers-reduced-motion, and switches itself
   off after 1 Jan 2027 (India time). To retire early, delete this file's
   <script> tag from the pages (and scripts/updates/templates/page.html).
   ========================================================================== */
(function () {
  "use strict";
  if (Date.now() >= Date.UTC(2027, 0, 1, 18, 30)) return;
  var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  if (mq && mq.matches) return;

  var canvas = document.createElement("canvas");
  canvas.className = "site-snow";
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none";
  var ctx = canvas.getContext("2d");
  if (!ctx) return;

  var flakes = [], w = 0, h = 0, dpr = 1, raf = 0, last = 0, wind = 0, t = 0;

  function count() { return Math.round(Math.min(70, Math.max(22, (w * h) / 22000))); }
  function flake(top) {
    var r = 0.8 + Math.random() * 2.2;
    return {
      x: Math.random() * w,
      y: top ? -10 - Math.random() * h * 0.3 : Math.random() * h,
      r: r,
      vy: 14 + r * 9 + Math.random() * 8,       // px per second; bigger falls faster
      sway: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      a: 0.35 + Math.random() * 0.5
    };
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = count();
    while (flakes.length < n) flakes.push(flake(false));
    flakes.length = n;
  }
  function colour() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "255,255,255" : "128,154,186";
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now; t += dt;
    wind = Math.sin(t * 0.15) * 10;
    ctx.clearRect(0, 0, w, h);
    var c = colour();
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy * dt;
      f.x += (wind + Math.sin(t * f.sway + f.phase) * 12) * dt;
      if (f.y - f.r > h) { flakes[i] = flake(true); continue; }
      if (f.x < -10) f.x = w + 10; else if (f.x > w + 10) f.x = -10;
      ctx.beginPath();
      ctx.fillStyle = "rgba(" + c + "," + f.a + ")";
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

  function init() {
    document.body.appendChild(canvas);
    resize();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
    if (mq && mq.addEventListener) mq.addEventListener("change", function (e) { if (e.matches) { stop(); canvas.remove(); } });
    start();
  }
  if (document.body) init(); else document.addEventListener("DOMContentLoaded", init);
})();
