/* Merry Christmas welcome popup (Christmas 2026), second design: a gift box
   opens and Santa Muse pops out.
   Shows once per visitor, only between SHOW_FROM and SHOW_UNTIL (India time),
   then does nothing. Styles are injected only when it shows.
   Kept light on purpose: the backdrop is painted once, every animation plays
   once and stops (nothing loops), and there is no backdrop blur.
   Preview any time: add ?christmas to a URL (ignores the date and the "seen" flag). */
(function () {
  'use strict';

  var SHOW_FROM = Date.parse('2026-12-24T00:00:00+05:30');
  var SHOW_UNTIL = Date.parse('2026-12-26T00:00:00+05:30'); // hides itself after 25 Dec 2026, 11:59 pm IST
  var SEEN_KEY = 'avhishek-christmas-2026-v2-seen';

  var forced = /[?&]christmas\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < SHOW_FROM || now >= SHOW_UNTIL)) return;

  function seen() { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return false; } }
  function markSeen() { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {} }
  if (!forced && seen()) return;
  if (navigator.webdriver && !forced) return; // keep bots and link-preview renderers out

  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var CSS = [
    '@font-face{font-family:"Great Vibes";src:url("/assets/great-vibes.woff2") format("woff2");font-weight:400;font-display:swap}',
    '.xm{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;box-sizing:border-box;font-family:var(--site-font,system-ui,sans-serif);-webkit-font-smoothing:antialiased}',
    '.xm *,.xm *::before,.xm *::after{box-sizing:border-box}',
    '.xm-scrim{position:absolute;inset:0;background:rgba(3,10,8,.72);opacity:0;transition:opacity .4s var(--ease,ease)}',
    '.xm-card{position:relative;display:grid;grid-template-columns:1fr 372px;width:min(800px,100%);height:480px;max-height:calc(100dvh - 32px);overflow:hidden;border-radius:32px;color:#f6efe0;background:#0b2b22;box-shadow:0 0 0 1px rgba(255,226,170,.22),0 30px 80px rgba(0,0,0,.45);opacity:0;transform:translateY(18px) scale(.97);transition:opacity .4s var(--ease,ease),transform .55s cubic-bezier(.2,.9,.25,1)}',
    '.xm-card:focus{outline:none}',
    '.xm.is-open .xm-scrim{opacity:1}',
    '.xm.is-open .xm-card{opacity:1;transform:none}',
    '.xm.is-closing .xm-scrim{opacity:0;transition-duration:.25s}',
    '.xm.is-closing .xm-card{opacity:0;transform:translateY(8px) scale(.98);transition-duration:.22s}',
    '.xm-bg,.xm-burst{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}',
    '.xm-burst{z-index:6}',
    /* text */
    '.xm-text{position:relative;z-index:4;align-self:center;padding:44px 0 0 52px}',
    '.xm-title{margin:0;font-family:"Great Vibes",cursive;font-size:104px;font-weight:400;line-height:.86;letter-spacing:0;color:#ffdc93}',
    '.xm-title span{display:block;width:max-content;padding:.24em .3em .22em;margin:-.24em -.3em -.22em;color:transparent;background:linear-gradient(100deg,#ffd27a,#fff3d0 48%,#ffcf78);-webkit-background-clip:text;background-clip:text}',
    '.xm-title span+span{margin-left:.06em}',
    '.xm-lead{margin:26px 0 0;max-width:33ch;font-size:16px;line-height:1.5;color:#d9e3da;text-wrap:pretty}',
    '.xm-row{display:flex;align-items:center;gap:20px;margin-top:26px}',
    '.xm-sign{margin:0;font-size:13px;line-height:1.4;color:#b5c7bb}',
    '.xm-sign strong{display:block;font-size:14px;font-weight:600;color:#fff}',
    '.xm-cta{min-height:48px;padding:0 26px;border:0;border-radius:980px;font:inherit;font-size:15px;font-weight:600;white-space:nowrap;cursor:pointer;color:#3a2203;background:linear-gradient(180deg,#ffe3a3,#f2b84e);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 2px 0 #b97f22,0 10px 20px rgba(0,0,0,.28);transition:transform .16s var(--ease,ease)}',
    '@media (hover:hover){.xm-cta:hover{transform:translateY(-1px)}}',
    '.xm-cta:active{transform:translateY(1px) scale(.98)}',
    '.xm-close{position:absolute;top:14px;right:14px;z-index:7;display:grid;place-items:center;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:rgba(4,22,17,.72);color:#fff;cursor:pointer;transition:transform .16s var(--ease,ease),background .16s}',
    '@media (hover:hover){.xm-close:hover{background:#041611}}',
    '.xm-close:active{transform:scale(.93)}',
    '.xm-close svg{width:14px;height:14px}',
    '.xm-cta:focus-visible,.xm-close:focus-visible,.xm-gift:focus-visible{outline:3px solid #ffe3a3;outline-offset:3px}',
    /* gift */
    '.xm-gift{position:relative;z-index:3;align-self:end;justify-self:center;display:block;width:300px;height:400px;margin:0 28px 26px 0;padding:0;border:0;border-radius:24px;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.xm-gift>*{position:absolute;pointer-events:none}',
    '.xm-shadow{left:-14px;right:-14px;bottom:-10px;height:34px;border-radius:50%;background:radial-gradient(closest-side,rgba(20,40,50,.5),transparent)}',
    '.xm-back{left:30px;bottom:140px;width:240px;height:26px}',
    '.xm-window{left:0;right:0;top:0;bottom:12px;overflow:hidden}',
    '.xm-muse{position:absolute;left:50%;top:16px;width:238px;height:auto;margin-left:-119px;transform-origin:50% 90%}',
    '.xm-front{left:24px;bottom:0;width:252px;height:156px}',
    '.xm-lid{left:12px;bottom:142px;width:276px;height:96px;transform:translate(92px,150px) rotate(24deg);opacity:0}',
    '@keyframes xm-box{0%,100%{transform:none}20%{transform:rotate(-2.4deg)}40%{transform:rotate(2.4deg)}60%{transform:rotate(-2deg)}80%{transform:rotate(1.4deg)}}',
    '@keyframes xm-lid{0%,30%{opacity:1;transform:none}8%{transform:rotate(-2.4deg)}16%{transform:rotate(2.4deg)}24%{transform:rotate(-2deg)}62%{opacity:1;transform:translate(70px,-190px) rotate(38deg)}100%{opacity:0;transform:translate(150px,-60px) rotate(88deg)}}',
    '@keyframes xm-pop{0%{transform:translateY(330px) scale(.9)}52%{transform:translateY(-14px) scale(1.02,1.03)}72%{transform:translateY(7px) scale(1.01,.985)}100%{transform:none}}',
    '@keyframes xm-wave{0%,100%{transform:none}25%{transform:rotate(-3.5deg)}75%{transform:rotate(3.5deg)}}',
    '@keyframes xm-write{from{clip-path:inset(-20% 100% -20% -10%)}to{clip-path:inset(-20% -10% -20% -10%)}}',
    '.xm.is-play .xm-front,.xm.is-play .xm-back{transform-origin:50% 100%;animation:xm-box .5s ease-in-out .45s both}',
    '.xm.is-play .xm-lid{animation:xm-lid 1.5s cubic-bezier(.3,.1,.4,1) .45s both}',
    '.xm.is-play .xm-muse{animation:xm-pop .85s cubic-bezier(.3,.7,.3,1) 1.05s both,xm-wave 1.1s ease-in-out 2.1s 2}',
    '.xm.is-play .xm-title span{animation:xm-write .75s cubic-bezier(.5,.1,.3,1) .3s both}',
    '.xm.is-play .xm-title span+span{animation-duration:.95s;animation-delay:.85s}',
    '.xm.is-again .xm-muse{animation:xm-pop .8s cubic-bezier(.3,.7,.3,1) both,xm-wave 1.1s ease-in-out .85s 1}',
    'html.xm-lock,html.xm-lock body{overflow:hidden}',
    /* phones and narrow windows: gift on top, words below */
    '@media (max-width:760px){.xm-card{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto;width:min(400px,100%);height:auto;border-radius:28px;text-align:center}.xm-gift{order:-1;width:225px;height:300px;margin:22px 0 0;transform:none}.xm-gift>*{zoom:.75}.xm-text{padding:20px 22px 24px}.xm-title{font-size:min(13.4vw,54px);line-height:1;white-space:nowrap}.xm-title span,.xm-title span+span{display:inline-block;width:auto;margin:-.24em -.3em -.22em}.xm-title span+span{margin-left:-.08em}.xm-lead{margin:12px auto 0;font-size:15px}.xm-row{flex-direction:column-reverse;gap:14px;margin-top:16px}.xm-sign strong{display:inline;margin-right:6px}.xm-cta{width:100%}}',
    '@media (max-width:760px) and (max-height:640px){.xm-gift{width:165px;height:220px;margin-top:16px}.xm-gift>*{zoom:.55}}',
    '@media (min-width:761px) and (max-height:510px){.xm-card{overflow:auto}}',
    '@media (prefers-reduced-motion:reduce){.xm-card,.xm.is-closing .xm-card{transform:none;transition:opacity .2s linear}.xm-scrim{transition:opacity .2s linear}}'
  ].join('');

  /* ---- gift box art ---- */
  var DEFS =
    '<linearGradient id="xmF" x1="0" x2="1"><stop offset="0" stop-color="#a50d20"/><stop offset=".22" stop-color="#d81f34"/><stop offset=".62" stop-color="#c4162b"/><stop offset="1" stop-color="#7e0716"/></linearGradient>' +
    '<linearGradient id="xmD" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3c0009" stop-opacity=".55"/><stop offset=".2" stop-color="#3c0009" stop-opacity="0"/><stop offset=".75" stop-color="#3c0009" stop-opacity="0"/><stop offset="1" stop-color="#3c0009" stop-opacity=".4"/></linearGradient>' +
    '<linearGradient id="xmG" x1="0" x2="1"><stop offset="0" stop-color="#c98a28"/><stop offset=".3" stop-color="#ffe9ae"/><stop offset=".55" stop-color="#f0bb55"/><stop offset="1" stop-color="#a96d18"/></linearGradient>';

  function svg(cls, w, h, body) {
    return '<svg class="' + cls + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false">' + body + '</svg>';
  }
  var BACK = svg('xm-back', 240, 26, '<ellipse cx="120" cy="13" rx="120" ry="13" fill="#4a040f"/>');
  var FRONT = svg('xm-front', 252, 156, '<defs>' + DEFS + '</defs>' +
    '<path d="M4 12Q126 34 248 12L240 142Q239 153 228 153H24Q13 153 12 142Z" fill="url(#xmF)"/>' +
    '<path d="M4 12Q126 34 248 12L240 142Q239 153 228 153H24Q13 153 12 142Z" fill="url(#xmD)"/>' +
    '<path d="M106 22Q126 24 146 22L144 153H108Z" fill="url(#xmG)"/>' +
    '<path d="M4 12Q126 34 248 12" fill="none" stroke="#ff7b86" stroke-opacity=".75" stroke-width="2.5" stroke-linecap="round"/>');
  var LID = svg('xm-lid', 276, 96,
    '<rect x="4" y="50" width="268" height="42" rx="9" fill="url(#xmF)"/><rect x="4" y="50" width="268" height="42" rx="9" fill="url(#xmD)" opacity=".6"/>' +
    '<rect x="118" y="50" width="40" height="42" fill="url(#xmG)"/>' +
    '<path d="M138 50C112 2 58 0 62 28C65 48 112 50 138 50Z" fill="url(#xmG)"/><path d="M138 50C164 2 218 0 214 28C211 48 164 50 138 50Z" fill="url(#xmG)"/>' +
    '<path d="M126 47C108 24 82 16 80 28C80 40 108 46 126 47ZM150 47C168 24 194 16 196 28C196 40 168 46 150 47Z" fill="#8a5410" opacity=".75"/>' +
    '<rect x="124" y="34" width="28" height="22" rx="9" fill="url(#xmG)"/>');

  /* ---- backdrop, painted once ---- */
  function paint(card, canvas) {
    var W = card.clientWidth, H = card.clientHeight, d = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * d; canvas.height = H * d;
    var c = canvas.getContext('2d');
    if (!c) return;
    c.scale(d, d);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var wide = W > 600, fx = wide ? W - 214 : W / 2, fy = wide ? H * 0.52 : 170;
    var floor = wide ? H - 74 : root.querySelector('.xm-gift').offsetTop + root.querySelector('.xm-gift').offsetHeight - 26;

    var g = c.createRadialGradient(fx, fy, 10, fx, fy, Math.max(W, H) * 0.85);
    g.addColorStop(0, '#2f7156'); g.addColorStop(0.42, '#13443a'); g.addColorStop(1, '#071f19');
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    // out-of-focus fairy lights around the gift
    var warm = ['255,205,110', '255,226,160', '255,160,90', '255,110,100'], i;
    for (i = 0; i < 34; i++) {
      var a = rnd() * 6.283, far = 70 + rnd() * 190;
      var x = fx + Math.cos(a) * far * 1.05, y = fy - 10 + Math.sin(a) * far * 0.8, r = 7 + rnd() * 19;
      if (wide && x < 400 || y > floor - 10) continue;
      var al = 0.10 + rnd() * 0.20, col = warm[Math.floor(rnd() * 4)];
      var b = c.createRadialGradient(x, y, 0, x, y, r);
      b.addColorStop(0, 'rgba(' + col + ',' + al * 0.75 + ')'); b.addColorStop(0.86, 'rgba(' + col + ',' + al + ')'); b.addColorStop(1, 'rgba(' + col + ',0)');
      c.fillStyle = b; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill();
    }

    // snow the gift stands on
    var s = c.createLinearGradient(0, floor - 20, 0, floor + 80);
    if (wide) { s.addColorStop(0, '#f3f8fa'); s.addColorStop(1, '#b9d0d6'); }
    else { s.addColorStop(0, '#f3f8fa'); s.addColorStop(0.5, 'rgba(190,214,216,.55)'); s.addColorStop(0.85, 'rgba(160,190,190,0)'); }
    c.fillStyle = s; c.beginPath();
    if (wide) { c.moveTo(W * 0.40, H); c.bezierCurveTo(W * 0.52, H - 10, W * 0.58, floor - 2, W * 0.74, floor); c.bezierCurveTo(W * 0.86, floor + 2, W * 0.94, floor + 16, W, floor + 6); c.lineTo(W, H); }
    else { c.moveTo(0, floor + 16); c.bezierCurveTo(W * 0.25, floor - 8, W * 0.7, floor - 10, W, floor + 12); c.lineTo(W, floor + 80); c.lineTo(0, floor + 80); }
    c.fill();

    // pine garland along the top edge
    var n = Math.round(W / 1.1), greens = ['#0f3d28', '#1b5a38', '#2b7a4b', '#44955f'];
    var sag = wide ? 26 : 16;
    function gy(px) { return 2 + sag * Math.abs(Math.sin(px / W * Math.PI * (wide ? 3 : 2))); }
    c.lineCap = 'round';
    for (var layer = 0; layer < 4; layer++) {
      c.strokeStyle = greens[layer]; c.lineWidth = 1.7 - layer * 0.15; c.beginPath();
      for (i = 0; i < n; i++) {
        var px = rnd() * (W + 20) - 10, py = gy(px) + (rnd() - 0.5) * 9, an = rnd() * 3.5 - 0.2, len = (wide ? 17 : 13) - layer * 2.4;
        c.moveTo(px, py); c.lineTo(px + Math.cos(an) * len, py + Math.sin(an) * len);
      }
      c.stroke();
    }
    var step = wide ? 38 : 32;
    for (i = 0; i * step < W; i++) {
      var lx = i * step + 14, ly = gy(lx) + 6 + (i % 2) * 7;
      var h = c.createRadialGradient(lx, ly, 0, lx, ly, 15);
      h.addColorStop(0, 'rgba(255,248,215,1)'); h.addColorStop(0.16, 'rgba(255,214,120,1)'); h.addColorStop(0.24, 'rgba(255,190,90,.42)'); h.addColorStop(1, 'rgba(255,180,80,0)');
      c.fillStyle = h; c.beginPath(); c.arc(lx, ly, 15, 0, 6.283); c.fill();
    }
    // baubles
    function bauble(bx, drop, r, hi, mid, lo) {
      var top = gy(bx) + 6, by = top + drop;
      c.strokeStyle = 'rgba(255,220,150,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx, top); c.lineTo(bx, by - r); c.stroke();
      c.fillStyle = '#e4b25a'; c.fillRect(bx - r * 0.24, by - r - 4, r * 0.48, 6);
      var q = c.createRadialGradient(bx - r * 0.36, by - r * 0.4, r * 0.05, bx, by, r);
      q.addColorStop(0, hi); q.addColorStop(0.35, mid); q.addColorStop(1, lo);
      c.fillStyle = q; c.beginPath(); c.arc(bx, by, r, 0, 6.283); c.fill();
    }
    if (wide) {
      bauble(W * 0.075, 26, 13, '#ffd9d6', '#d3263a', '#6d0614');
      bauble(W * 0.435, 48, 16, '#fff7dc', '#f0bd57', '#8d5a14');
      bauble(W * 0.505, 22, 11, '#ffd9d6', '#d3263a', '#6d0614');
    } else {
      bauble(W * 0.10, 44, 13, '#ffd9d6', '#d3263a', '#6d0614');
      bauble(W * 0.19, 20, 9, '#fff7dc', '#f0bd57', '#8d5a14');
    }
  }

  /* ---- one burst of gold and ribbon, then the loop ends ---- */
  var raf = 0;
  function burst() {
    var cv = root && root.querySelector('.xm-burst'), gift = root && root.querySelector('.xm-gift');
    if (!cv || reduce) return;
    var W = cv.clientWidth, H = cv.clientHeight, c = cv.getContext('2d');
    if (!c) return;
    cancelAnimationFrame(raf);
    cv.width = W; cv.height = H;
    var ox = gift.offsetLeft + gift.offsetWidth / 2, oy = gift.offsetTop + gift.offsetHeight * 0.6;
    var cols = ['#ffd77f', '#fff1c6', '#f0b548', '#ff5964', '#ffffff'], ps = [], i;
    for (i = 0; i < 54; i++) {
      var an = -Math.PI / 2 + (Math.random() - 0.5) * 2.1, v = 330 + Math.random() * 430;
      ps.push({ x: ox + (Math.random() - 0.5) * 90, y: oy, vx: Math.cos(an) * v, vy: Math.sin(an) * v, r: Math.random() * 6, w: (Math.random() - 0.5) * 12, s: 3 + Math.random() * 4, c: cols[i % 5], k: i % 3 });
    }
    var t0 = 0, last = 0;
    function frame(t) {
      if (!root) return;
      if (!t0) { t0 = last = t; }
      var dt = Math.min(0.033, (t - last) / 1000), age = (t - t0) / 1000;
      last = t;
      c.clearRect(0, 0, W, H);
      if (age > 2.2) return;
      c.globalAlpha = Math.min(1, (2.2 - age) / 0.7);
      for (var j = 0; j < ps.length; j++) {
        var p = ps[j];
        p.vx *= 1 - 1.3 * dt; p.vy = p.vy * (1 - 1.3 * dt) + 620 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt;
        c.setTransform(Math.cos(p.r), Math.sin(p.r), -Math.sin(p.r), Math.cos(p.r), p.x, p.y);
        c.fillStyle = p.c;
        if (p.k === 0) c.fillRect(-p.s, -1.5, p.s * 2, 3);
        else if (p.k === 1) { c.beginPath(); c.arc(0, 0, p.s * 0.55, 0, 6.283); c.fill(); }
        else { c.beginPath(); for (var q = 0; q < 8; q++) { var rr = q % 2 ? p.s * 0.42 : p.s * 1.3; c.lineTo(Math.cos(q * 0.7854) * rr, Math.sin(q * 0.7854) * rr); } c.fill(); }
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  var root, lastFocus, closing = false, burstTimer = 0;

  function repaint() { if (root) paint(root.querySelector('.xm-card'), root.querySelector('.xm-bg')); }

  function again() {
    if (!root || reduce) return;
    clearTimeout(burstTimer);
    root.classList.remove('is-play', 'is-again');
    void root.offsetWidth; // restart the hop
    root.classList.add('is-again');
    burstTimer = setTimeout(burst, 160);
  }

  function close() {
    if (!root || closing) return;
    closing = true;
    markSeen();
    clearTimeout(burstTimer);
    cancelAnimationFrame(raf);
    root.classList.add('is-closing');
    root.classList.remove('is-open');
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', repaint);
    setTimeout(function () {
      if (root && root.parentNode) root.parentNode.removeChild(root);
      document.documentElement.classList.remove('xm-lock');
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
      root = null;
    }, 260);
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab' || !root) return;
    var f = root.querySelectorAll('button'), first = f[0], last = f[f.length - 1], at = document.activeElement;
    if (at === root.querySelector('.xm-card') || !root.contains(at)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && at === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
  }

  function open() {
    if (document.querySelector('.xm')) return;
    var style = document.createElement('style');
    style.id = 'xm-style';
    style.textContent = CSS;
    document.head.appendChild(style);

    root = document.createElement('div');
    root.className = 'xm';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'xm-title');
    root.setAttribute('aria-describedby', 'xm-lead');
    root.innerHTML =
      '<div class="xm-scrim" data-xm-close></div>' +
      '<div class="xm-card" tabindex="-1">' +
        '<canvas class="xm-bg" aria-hidden="true"></canvas>' +
        '<div class="xm-text">' +
          '<h2 class="xm-title" id="xm-title"><span>Merry </span><span>Christmas</span></h2>' +
          '<p class="xm-lead" id="xm-lead">Wishing you and your family a warm, joyful day, and a new year full of good health, happy moments and rewarding swipes.</p>' +
          '<div class="xm-row"><button type="button" class="xm-cta" data-xm-close>Same to you!</button>' +
          '<p class="xm-sign"><strong>Abhishek Meena</strong>avhishek.in</p></div>' +
        '</div>' +
        '<button type="button" class="xm-gift" aria-label="Open the gift again">' +
          '<span class="xm-shadow"></span>' + BACK +
          '<span class="xm-window"><img class="xm-muse" src="/assets/muse/muse-santa-gift.webp" width="426" height="600" alt=""></span>' +
          FRONT + LID +
        '</button>' +
        '<canvas class="xm-burst" aria-hidden="true"></canvas>' +
        '<button type="button" class="xm-close" data-xm-close aria-label="Close">' +
          '<svg viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        '</button>' +
      '</div>';

    root.addEventListener('click', function (e) {
      if (!e.target.closest) return;
      if (e.target.closest('[data-xm-close]')) close();
      else if (e.target.closest('.xm-gift')) again();
    });

    lastFocus = document.activeElement;
    document.body.appendChild(root);
    document.documentElement.classList.add('xm-lock');
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', repaint);
    markSeen(); // counts as seen even if they navigate away without closing

    var started = false;
    function play() {
      if (started || !root) return;
      started = true;
      repaint();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          if (!root) return;
          root.classList.add('is-open');
          if (!reduce) { root.classList.add('is-play'); burstTimer = setTimeout(burst, 1150); }
          var card = root.querySelector('.xm-card');
          try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); }
        });
      });
    }
    // wait for Muse and the script font, but never longer than 1.5 seconds
    var img = root.querySelector('.xm-muse'), waits = [];
    if (img.decode) waits.push(img.decode().catch(function () {}));
    if (document.fonts && document.fonts.load) waits.push(document.fonts.load('60px "Great Vibes"').catch(function () {}));
    if (window.Promise) Promise.all(waits).then(play);
    setTimeout(play, 1500);
  }

  function start() { setTimeout(open, forced ? 300 : 1100); }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
