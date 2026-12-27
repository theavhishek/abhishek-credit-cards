/* ==========================================================================
   Scratch card for a promo code in an update article (scratch: in the
   frontmatter, placed where the body has {{scratch}}). Vanilla port of a
   React "ScratchCard" Abhishek sent on 2026-12-27: satin metal card with a
   flower print, grey latex strip scratched off with a coin-edge brush,
   sheen sweep on reveal, then a copy button.

   The code is in the page HTML, so it reads without JavaScript; this script
   only lays the latex over it. Keyboard and screen readers: the strip is a
   button, Enter or Space reveals the code at once.
   ========================================================================== */
(function () {
  "use strict";

  var LATEX = [139, 142, 149];
  var BRISTLES = 16;
  var FADE_MS = 420;
  var SWEEP_MS = 1100;
  var COPIED_MS = 1600;
  var SAMPLE_W = 64;
  var SAMPLE_H = 16;
  var THRESHOLD = 0.6;
  var BRUSH = 24;

  var FLOWER = "M155.7 142.6C146.1 139.9 142.5 128.3 148.7 120.5L187.8 71.5C197.9 58.8 216.2 56.4 229.2 66.1L255.6 85.8C261.7 90.3 264.3 98.3 262.1 105.6L251.4 139.8C246.6 155.4 230.1 164.2 214.4 159.7L155.7 142.6ZM143.4 115.9C137.8 124.1 125.6 124.1 120.1 115.7L85.6 63.4C76.7 49.9 80.1 31.7 93.3 22.4L120.2 3.3C126.4 -1.1 134.8 -1.1 141 3.3L170.2 24C183.6 33.4 186.9 51.8 177.7 65.3L143.4 115.9ZM115.1 118.1C121.2 126 117.3 137.6 107.7 140.2L47.3 156.9C31.7 161.2 15.5 152.3 10.6 136.9L0.8 105.4C-1.5 98.1 1.1 90.2 7.2 85.6L35.9 64.2C49 54.5 67.5 57 77.6 69.9L115.1 118.1ZM109.7 146.5C119.1 143.3 128.8 150.7 128.1 160.7L124.1 223.3C123 239.4 109.4 251.8 93.2 251.3L60.3 250.3C52.6 250.1 46 245.1 43.7 237.8L32.8 203.6C27.9 188.1 36.3 171.4 51.8 166.2L109.7 146.5ZM133.1 159.8C132.9 149.8 143 142.9 152.3 146.6L210.5 169.8C225.6 175.8 233.1 192.6 227.7 207.8L216.5 238.8C213.9 246 207.1 250.8 199.5 250.8L163.7 250.5C147.3 250.4 134.1 237.2 133.9 220.9L133.1 159.8Z";
  var CX = 131.5, CY = 128, FLOWER_SIZE = 263;

  function svgUrl(body, w, h, extra) {
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" ' + (extra || "") + ">" + body + "</svg>") + '")';
  }
  function flower(x, y, size, turn) {
    return '<path transform="translate(' + x + " " + y + ") rotate(" + turn + ") scale(" + size / FLOWER_SIZE + ") translate(" + -CX + " " + -CY + ')" d="' + FLOWER + '"/>';
  }
  // Half-drop repeat that runs off every edge like a printed sheet, fainter under the brand and label.
  var FAINT = [1, 14];
  var parts = [];
  for (var i = 0; i < 24; i++) {
    var col = i % 6, row = Math.floor(i / 6);
    var p = flower(col * 70 - 8, row * 70 + (col % 2) * 35 - (i === 7 ? 23 : 14), 60, col % 2 ? 24 : -12);
    parts.push(FAINT.indexOf(i) >= 0 ? '<g opacity="0.35">' + p + "</g>" : p);
  }
  var PATTERN = svgUrl(parts.join(""), 320, 202, 'preserveAspectRatio="none"');
  function noise(freq, seed, slope, shift) {
    var f = '<feFuncR type="linear" slope="' + slope + '" intercept="' + shift + '"/>';
    return svgUrl('<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="' + freq + '" numOctaves="2" seed="' + seed + '" stitchTiles="stitch"/><feColorMatrix values="0.6 0.6 0 0 0 0.6 0.6 0 0 0 0.6 0.6 0 0 0 0 0 0 0 1"/><feComponentTransfer>' + f + f.replace("feFuncR", "feFuncG") + f.replace("feFuncR", "feFuncB") + '</feComponentTransfer></filter><rect width="100%" height="100%" filter="url(#n)"/>', 180, 180);
  }
  var GRAIN = noise(1.37, 4, 2.6, -1.06);
  var FLAKE = noise(0.7, 11, 7, -4.9);
  var UNDERPRINT = svgUrl(flower(8, 6.25, 11, -12) + flower(24, 18.75, 11, 24), 32, 25);

  var reduced = function () { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; };
  var clamp = function (n, a, b) { return Math.min(Math.max(n, a), b); };
  function setMask(el, image, size) {
    el.style.maskImage = el.style.webkitMaskImage = image;
    el.style.maskSize = el.style.webkitMaskSize = size || "100% 100%";
  }

  function paintLatex(ctx, w, h, dpr) {
    var pw = ctx.canvas.width, ph = ctx.canvas.height;
    var image = ctx.createImageData(pw, ph), d = image.data;
    for (var y = 0; y < ph; y++) {
      var fall = (0.5 - y / ph) * 9;
      for (var x = 0; x < pw; x++) {
        var k = (y * pw + x) * 4, speck = Math.random();
        var n = (Math.random() - 0.5) * 17 + (speck > 0.985 ? 26 : speck < 0.012 ? -24 : 0);
        d[k] = LATEX[0] + n + fall; d[k + 1] = LATEX[1] + n + fall; d[k + 2] = LATEX[2] + n + fall; d[k + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var shape = new Path2D(FLOWER), scale = 13 / FLOWER_SIZE;
    [[0.7, "rgba(255,255,255,0.14)"], [0, "rgba(40,44,54,0.2)"]].forEach(function (t) {
      ctx.fillStyle = t[1];
      for (var r = 0; r * 12.5 < h + 13; r++) {
        for (var x2 = r % 2 ? 24 : 8; x2 < w + 13; x2 += 32) {
          ctx.save();
          ctx.translate(x2, r * 12.5 + 6.25 + t[0]);
          ctx.rotate(r % 2 ? 0.42 : -0.21);
          ctx.scale(scale, scale);
          ctx.translate(-CX, -CY);
          ctx.fill(shape);
          ctx.restore();
        }
      }
    });
  }

  function createStrip(button, canvas, onThreshold) {
    var ctx = canvas.getContext("2d");
    var sample = document.createElement("canvas");
    sample.width = SAMPLE_W; sample.height = SAMPLE_H;
    var sctx = sample.getContext("2d", { willReadFrequently: true });
    var w = 0, h = 0, last = null, grip = [], moves = 0, done = false;

    function paint() {
      var dpr = Math.min(window.devicePixelRatio || 1, 3);
      w = button.offsetWidth; h = button.offsetHeight;
      if (!ctx || !w || !h) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      paintLatex(ctx, w, h, dpr);
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineCap = "round";
      ctx.strokeStyle = "#000";
      button.style.backgroundColor = "transparent";
    }
    function resize() {
      if (button.offsetWidth === w && button.offsetHeight === h) return;
      var before = document.createElement("canvas");
      before.width = canvas.width; before.height = canvas.height;
      var worn = moves > 0 && before.width > 0;
      if (worn) before.getContext("2d").drawImage(canvas, 0, 0);
      paint();
      if (!worn || !ctx) return;
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(before, 0, 0, w, h);
      ctx.globalCompositeOperation = "destination-out";
    }
    function cleared() {
      if (!sctx) return 0;
      sctx.clearRect(0, 0, SAMPLE_W, SAMPLE_H);
      sctx.drawImage(canvas, 0, 0, SAMPLE_W, SAMPLE_H);
      var d = sctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H).data, sum = 0;
      for (var i = 3; i < d.length; i += 4) sum += d[i];
      return 1 - sum / (255 * SAMPLE_W * SAMPLE_H);
    }
    function check() {
      if (done || cleared() < THRESHOLD) return;
      done = true;
      onThreshold();
    }
    // A coin edge: parallel bristles that each grip differently, so a pass leaves thin streaks behind.
    function drag(from, to) {
      if (!ctx) return;
      var dx = to.x - from.x, dy = to.y - from.y, len = Math.hypot(dx, dy);
      if (len < 0.4) return;
      var gap = BRUSH / BRISTLES, nx = -dy / len, ny = dx / len, steps = Math.max(1, Math.ceil(len / 3));
      for (var s = 0; s < steps; s++) {
        var ax = from.x + (dx * s) / steps, ay = from.y + (dy * s) / steps;
        var bx = from.x + (dx * (s + 1)) / steps, by = from.y + (dy * (s + 1)) / steps;
        for (var i = 0; i < BRISTLES; i++) {
          var side = (i / (BRISTLES - 1)) * 2 - 1;
          grip[i] = clamp(grip[i] + (Math.random() - 0.485) * 0.2, 0, 1);
          if (grip[i] < 0.17 + Math.pow(Math.abs(side), 4) * 0.45) continue;
          var off = (side * BRUSH) / 2 + (Math.random() - 0.5) * 0.5;
          var lead = (0.5 - side * side) * BRUSH * 0.3 + Math.random() * 1.2;
          var ox = nx * off + (dx / len) * lead, oy = ny * off + (dy / len) * lead;
          ctx.lineWidth = gap * (1.05 + grip[i] * 0.5);
          ctx.beginPath();
          ctx.moveTo(ax + ox, ay + oy);
          ctx.lineTo(bx + ox, by + oy);
          ctx.stroke();
        }
      }
    }
    return {
      resize: resize,
      press: function (p) {
        if (done) return;
        last = p;
        grip = [];
        for (var i = 0; i < BRISTLES; i++) grip.push(0.35 + Math.random() * 0.65);
        drag({ x: p.x - 1.5, y: p.y - 1 }, { x: p.x + 1.5, y: p.y + 1 });
        moves += 1;
      },
      scratch: function (p) {
        if (!last || done) return;
        drag(last, p);
        last = p;
        moves += 1;
        if (moves % 6 === 0) check();
      },
      release: check,
    };
  }

  function setup(card) {
    var strip = card.querySelector(".usc-strip");
    var code = card.querySelector(".usc-code");
    var copy = card.querySelector(".usc-copy");
    var sheen = card.querySelector(".usc-sheen");
    if (!strip || !code) return;

    // Metal layers: print, grain and flake (built here so the page HTML stays small).
    var print = card.querySelector(".usc-print");
    if (print) setMask(print, PATTERN);
    var grain = card.querySelector(".usc-grain");
    if (grain) grain.style.backgroundImage = GRAIN;
    var flake = card.querySelector(".usc-flake");
    if (flake) flake.style.backgroundImage = FLAKE;
    var under = card.querySelector(".usc-under");
    if (under) setMask(under, UNDERPRINT, "32px 25px");

    if (copy) copy.addEventListener("click", function () {
      var text = card.getAttribute("data-code") || "";
      var done = function () {
        copy.classList.add("is-copied");
        copy.setAttribute("aria-label", "Copied");
        clearTimeout(copy._t);
        copy._t = setTimeout(function () { copy.classList.remove("is-copied"); copy.setAttribute("aria-label", "Copy code"); }, COPIED_MS);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () {});
    });

    var button = document.createElement("button");
    button.type = "button";
    button.className = "usc-latex";
    button.setAttribute("aria-label", "Reveal the code");
    button.style.backgroundColor = "rgb(" + LATEX.join(",") + ")";
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    button.appendChild(canvas);
    strip.appendChild(button);
    card.classList.add("is-ready");
    code.setAttribute("aria-hidden", "true");

    var open = false, pressed = false, fromPointer = false, fromKey = false, s;
    var at = function (e) { var r = button.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

    function reveal() {
      if (open) return;
      open = true;
      pressed = false;
      card.setAttribute("data-revealed", "");
      code.removeAttribute("aria-hidden");
      if (sheen && !reduced() && sheen.animate) sheen.animate({ transform: ["translateX(-100%)", "translateX(100%)"] }, { duration: SWEEP_MS, easing: "cubic-bezier(0.45, 0, 0.25, 1)" });
      setTimeout(function () {
        var refocus = fromKey && document.activeElement === button;
        observer.disconnect();
        button.remove();
        if (refocus) (copy || code).focus();
      }, FADE_MS);
    }

    s = createStrip(button, canvas, reveal);
    s.resize();
    var observer = new ResizeObserver(s.resize);
    observer.observe(button);

    button.addEventListener("pointerdown", function (e) {
      if (open || !e.isPrimary || e.button !== 0) return;
      button.setPointerCapture(e.pointerId);
      pressed = true; fromPointer = true; fromKey = false;
      s.press(at(e));
    });
    button.addEventListener("pointermove", function (e) {
      if (!pressed || !e.isPrimary) return;
      var batch = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (batch.length ? batch : [e]).forEach(function (m) { s.scratch(at(m)); });
    });
    var end = function (e) {
      if (!pressed || !e.isPrimary) return;
      pressed = false;
      s.release();
    };
    button.addEventListener("pointerup", end);
    button.addEventListener("pointercancel", end);
    button.addEventListener("keydown", function () { fromPointer = false; });
    // A click with no pointer press came from the keyboard or a screen reader.
    button.addEventListener("click", function () {
      var p = fromPointer;
      fromPointer = false;
      if (p) return;
      fromKey = true;
      reveal();
    });
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll(".up-scratch"), setup);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
