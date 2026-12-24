/* Merry Christmas welcome popup (Christmas 2026).
   Shows once per visitor, only between SHOW_FROM and SHOW_UNTIL (India time),
   then does nothing. Styles are injected only when it shows.
   Preview any time: add ?christmas to a URL (ignores the date and the "seen" flag). */
(function () {
  'use strict';

  var SHOW_FROM = Date.parse('2026-12-24T00:00:00+05:30');
  var SHOW_UNTIL = Date.parse('2026-12-26T00:00:00+05:30'); // hides itself after 25 Dec 2026, 11:59 pm IST
  var SEEN_KEY = 'avhishek-christmas-2026-seen';

  var forced = /[?&]christmas\b/.test(location.search);
  var now = Date.now();
  if (!forced && (now < SHOW_FROM || now >= SHOW_UNTIL)) return;

  function seen() { try { return localStorage.getItem(SEEN_KEY) === '1'; } catch (e) { return false; } }
  function markSeen() { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {} }
  if (!forced && seen()) return;
  if (navigator.webdriver && !forced) return; // keep bots and link-preview renderers out

  var CSS = [
    '@font-face{font-family:"Great Vibes";src:url("/assets/great-vibes.woff2") format("woff2");font-weight:400;font-display:swap}',
    '.xm{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:16px;box-sizing:border-box;font-family:var(--site-font,system-ui,sans-serif);-webkit-font-smoothing:antialiased}',
    '.xm *,.xm *::before,.xm *::after{box-sizing:border-box}',
    '.xm-scrim{position:absolute;inset:0;background:rgba(8,14,22,.45);-webkit-backdrop-filter:blur(10px) saturate(1.1);backdrop-filter:blur(10px) saturate(1.1);opacity:0;transition:opacity .45s var(--ease,ease)}',
    'html[data-theme="dark"] .xm-scrim{background:rgba(0,0,0,.64)}',
    '.xm-card{--xm-bg:#fff;--xm-red:#c8102e;--xm-shine:#ffb35c;position:relative;width:min(400px,100%);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;scrollbar-width:none;padding:0 26px 24px;border-radius:28px;text-align:center;color:var(--text,#1d1d1f);background:var(--xm-bg);border:1px solid rgba(0,0,0,.08);box-shadow:0 1px 2px rgba(0,0,0,.06),0 24px 70px rgba(10,30,40,.28);opacity:0;transform:translateY(18px) scale(.96);transition:opacity .5s var(--ease,ease),transform .6s cubic-bezier(.2,1.1,.3,1)}',
    'html[data-theme="dark"] .xm-card{--xm-bg:#1c1c1e;--xm-red:#ff5a5f;--xm-shine:#ffd28a;border-color:rgba(255,255,255,.12);box-shadow:0 30px 90px rgba(0,0,0,.7)}',
    '.xm-card::-webkit-scrollbar{display:none}',
    '.xm-card:focus{outline:none}',
    '.xm.is-open .xm-scrim{opacity:1}',
    '.xm.is-open .xm-card{opacity:1;transform:none}',
    '.xm.is-closing .xm-scrim{opacity:0;transition-duration:.3s}',
    '.xm.is-closing .xm-card{opacity:0;transform:translateY(10px) scale(.97);transition-duration:.25s}',
    /* night scene */
    '.xm-scene{position:relative;height:236px;margin:0 -26px;overflow:hidden;border-radius:27px 27px 0 0;background:radial-gradient(120% 90% at 78% 8%,rgba(255,226,160,.20) 0,transparent 42%),linear-gradient(180deg,#0a1830 0%,#0f2b45 48%,#174a52 100%)}',
    'html[data-theme="dark"] .xm-scene{background:radial-gradient(120% 90% at 78% 8%,rgba(255,226,160,.16) 0,transparent 42%),linear-gradient(180deg,#060e1c 0%,#0b2034 50%,#10363d 100%)}',
    '.xm-moon{position:absolute;right:46px;top:44px;width:30px;height:30px;border-radius:50%;background:#fff6dc;box-shadow:0 0 24px 6px rgba(255,236,190,.35),inset -7px -4px 0 rgba(230,206,150,.55)}',
    '.xm-star{position:absolute;width:2px;height:2px;border-radius:50%;background:#fff;box-shadow:0 0 4px rgba(255,255,255,.9);animation:xm-twinkle 3s ease-in-out infinite}',
    '@keyframes xm-twinkle{0%,100%{opacity:.9}50%{opacity:.25}}',
    '.xm-flake{position:absolute;top:-8px;border-radius:50%;background:#fff;opacity:.85;animation:xm-fall linear infinite}',
    '@keyframes xm-fall{0%{transform:translate(0,-10px)}100%{transform:translate(var(--dx),250px)}}',
    '.xm-garland{position:absolute;left:0;top:0;width:100%;height:46px;overflow:visible;z-index:2}',
    '.xm-garland path{fill:none;stroke:#1f5c3a;stroke-width:2.2;stroke-linecap:round}',
    '.xm-bulb{animation:xm-glow 2.2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}',
    '@keyframes xm-glow{0%,100%{opacity:1}50%{opacity:.4}}',
    '.xm-hills{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:96px;display:block;overflow:visible}',
    '.xm-hill-back{fill:#d9e6ee}',
    'html[data-theme="dark"] .xm-hill-back{fill:#2a3a44}',
    '.xm-hill-front{fill:var(--xm-bg)}',
    '.xm-tree{fill:#1d5a3f}',
    'html[data-theme="dark"] .xm-tree{fill:#16402f}',
    '.xm-tree-snow{fill:#fff;opacity:.9}',
    'html[data-theme="dark"] .xm-tree-snow{opacity:.55}',
    '.xm-muse{position:absolute;left:50%;bottom:10px;width:118px;height:auto;margin-left:-59px;z-index:3;transform-origin:50% 100%;animation:xm-sway 4s ease-in-out infinite;filter:drop-shadow(0 3px 4px rgba(0,0,0,.2))}',
    '@keyframes xm-sway{0%,100%{transform:rotate(-2.2deg)}50%{transform:rotate(2.2deg)}}',
    '.xm-muse-glow{position:absolute;left:50%;bottom:30px;width:170px;height:90px;margin-left:-85px;z-index:2;border-radius:50%;background:radial-gradient(closest-side,rgba(255,196,110,.42),transparent);animation:xm-breathe 3.2s ease-in-out infinite;pointer-events:none}',
    '@keyframes xm-breathe{0%,100%{opacity:.7;transform:scale(1)}50%{opacity:1;transform:scale(1.08)}}',
    /* text */
    '.xm-title{margin:10px 0 0;font-family:"Great Vibes",cursive;font-size:clamp(44px,12.5vw,54px);font-weight:400;line-height:1.2;letter-spacing:0;white-space:nowrap}',
    '.xm-word{display:inline-block;padding:.32em .3em .3em;margin:-.32em -.3em -.3em;color:transparent;background:linear-gradient(100deg,var(--xm-red) 0 40%,var(--xm-shine) 50%,var(--xm-red) 60% 100%) 0 0/300% 100% no-repeat;background-position:100% 0;-webkit-background-clip:text;background-clip:text;animation:xm-write 1.5s cubic-bezier(.45,.05,.35,1) .35s both,xm-shine 5.5s ease-in-out 2.4s infinite}',
    '@keyframes xm-write{from{clip-path:inset(-50% 100% -50% -50%)}to{clip-path:inset(-50% -50% -50% -50%)}}',
    '@keyframes xm-shine{0%{background-position:100% 0}45%,100%{background-position:0 0}}',
    '.xm-lead{margin:6px auto 0;max-width:31ch;font-size:15px;line-height:1.5;letter-spacing:-.01em;color:var(--muted,#6e6e73);text-wrap:pretty}',
    '.xm-sign{margin:16px 0 0;font-size:13px;line-height:1.35;color:var(--muted,#6e6e73)}',
    '.xm-sign strong{display:block;font-weight:600;color:var(--text,#1d1d1f)}',
    '.xm-cta{margin-top:20px;width:100%;min-height:46px;padding:0 20px;border:0;border-radius:980px;font:inherit;font-size:15px;font-weight:600;letter-spacing:-.01em;cursor:pointer;color:#fff;background:linear-gradient(180deg,#e0263f,#b00d26);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 1px 2px rgba(0,0,0,.12),0 8px 22px rgba(176,13,38,.3);transition:transform .2s var(--ease,ease),filter .2s}',
    'html[data-theme="dark"] .xm-cta{background:linear-gradient(180deg,#ff5a5f,#d8283a);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 8px 26px rgba(255,90,95,.22)}',
    '@media (hover:hover){.xm-cta:hover{filter:brightness(1.06);transform:translateY(-1px)}}',
    '.xm-cta:active{transform:scale(.98);filter:brightness(.95)}',
    '.xm-close{position:absolute;top:12px;right:12px;z-index:5;display:grid;place-items:center;width:34px;height:34px;padding:0;border:1px solid rgba(255,255,255,.22);border-radius:50%;background:rgba(255,255,255,.14);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;cursor:pointer;transition:background .2s,transform .2s var(--ease,ease)}',
    '@media (hover:hover){.xm-close:hover{background:rgba(255,255,255,.26)}}',
    '.xm-close:active{transform:scale(.92)}',
    '.xm-close svg{width:14px;height:14px}',
    '.xm-cta:focus-visible,.xm-close:focus-visible{outline:2px solid var(--focus,#0066cc);outline-offset:3px}',
    'html.xm-lock,html.xm-lock body{overflow:hidden}',
    '@media (max-width:640px){.xm{align-items:end;padding:12px 12px max(12px,env(safe-area-inset-bottom))}.xm-card{width:100%;border-radius:26px;transform:translateY(40px)}.xm-scene{border-radius:25px 25px 0 0;height:220px}.xm.is-closing .xm-card{transform:translateY(30px)}}',
    '@media (prefers-reduced-motion:reduce){.xm-star,.xm-bulb,.xm-muse,.xm-muse-glow,.xm-word{animation:none}.xm-word{clip-path:none}.xm-flake{display:none}.xm-card,.xm.is-closing .xm-card{transform:none;transition:opacity .2s linear}.xm-scrim{transition:opacity .2s linear}}'
  ].join('');

  var BULBS = ['#ff4d4d', '#ffd166', '#4ade80', '#60a5fa', '#ff4d4d', '#ffd166', '#4ade80', '#ff4d4d', '#60a5fa', '#ffd166'];

  function garland() {
    var out = '<svg class="xm-garland" viewBox="0 0 400 46" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<path d="M-4 4 Q50 30 100 8 Q150 32 200 8 Q250 32 300 8 Q350 30 404 4"/>';
    var xs = [20, 54, 90, 128, 166, 234, 272, 310, 346, 376];
    var ys = [14, 20, 15, 16, 21, 21, 16, 15, 20, 14];
    for (var i = 0; i < xs.length; i++) {
      var c = BULBS[i];
      out += '<g class="xm-bulb" style="animation-delay:' + (i * 0.23).toFixed(2) + 's">' +
        '<circle cx="' + xs[i] + '" cy="' + (ys[i] + 6) + '" r="8" fill="' + c + '" opacity=".25"/>' +
        '<rect x="' + (xs[i] - 2) + '" y="' + (ys[i] - 1) + '" width="4" height="3" rx="1" fill="#2c4a3a"/>' +
        '<ellipse cx="' + xs[i] + '" cy="' + (ys[i] + 6) + '" rx="3.4" ry="4.6" fill="' + c + '"/></g>';
    }
    return out + '</svg>';
  }

  function tree(x, base, h) {
    // a simple three-tier pine with snow on each tier
    var w = h * 0.62, t = '';
    for (var k = 0; k < 3; k++) {
      var top = base - h + k * h * 0.24, bot = top + h * 0.46, half = w * (0.32 + k * 0.17);
      t += '<path class="xm-tree" d="M' + x + ' ' + top.toFixed(1) + 'L' + (x + half).toFixed(1) + ' ' + bot.toFixed(1) + 'H' + (x - half).toFixed(1) + 'Z"/>' +
        '<path class="xm-tree-snow" d="M' + x + ' ' + top.toFixed(1) + 'L' + (x + half * 0.42).toFixed(1) + ' ' + (top + h * 0.2).toFixed(1) + 'Q' + x + ' ' + (top + h * 0.15).toFixed(1) + ' ' + (x - half * 0.42).toFixed(1) + ' ' + (top + h * 0.2).toFixed(1) + 'Z"/>';
    }
    return t + '<rect class="xm-tree" x="' + (x - 2.5) + '" y="' + (base - h * 0.08).toFixed(1) + '" width="5" height="' + (h * 0.16).toFixed(1) + '"/>';
  }

  function hills() {
    return '<svg class="xm-hills" viewBox="0 0 400 96" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<path class="xm-hill-back" d="M0 52 Q70 22 150 44 T300 36 T400 40 V96 H0Z"/>' +
      tree(46, 48, 46) + tree(78, 44, 32) + tree(330, 40, 44) + tree(362, 44, 30) +
      '<path class="xm-hill-front" d="M0 72 Q100 46 200 58 T400 62 V96 H0Z"/>' +
      '</svg>';
  }

  function sky() {
    var s = '';
    var stars = [[22, 62], [64, 92], [98, 54], [140, 80], [176, 50], [228, 70], [262, 98], [300, 58], [36, 118], [196, 108], [118, 124], [344, 112]];
    for (var i = 0; i < stars.length; i++) {
      s += '<span class="xm-star" style="left:' + (stars[i][0] / 4) + '%;top:' + stars[i][1] + 'px;animation-delay:' + (i * 0.37 % 3).toFixed(2) + 's"></span>';
    }
    for (var j = 0; j < 22; j++) {
      var size = 2 + (j * 7 % 4);
      s += '<span class="xm-flake" style="left:' + ((j * 37) % 100) + '%;width:' + size + 'px;height:' + size + 'px;--dx:' + ((j % 5) * 6 - 12) + 'px;animation-duration:' + (5 + (j * 13 % 6)) + 's;animation-delay:-' + ((j * 1.7) % 8).toFixed(1) + 's"></span>';
    }
    return s;
  }

  var root, lastFocus, closing = false;

  function close() {
    if (!root || closing) return;
    closing = true;
    markSeen();
    root.classList.add('is-closing');
    root.classList.remove('is-open');
    document.removeEventListener('keydown', onKey, true);
    var done = function () {
      if (root && root.parentNode) root.parentNode.removeChild(root);
      document.documentElement.classList.remove('xm-lock');
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
      root = null;
    };
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(done, reduce ? 200 : 320);
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab' && root) {
      var f = root.querySelectorAll('button');
      var first = f[0], last = f[f.length - 1];
      var card = root.querySelector('.xm-card');
      if (document.activeElement === card) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!root.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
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
        '<button type="button" class="xm-close" data-xm-close aria-label="Close">' +
          '<svg viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        '</button>' +
        '<div class="xm-scene" aria-hidden="true">' +
          '<span class="xm-moon"></span>' + sky() + garland() + hills() +
          '<span class="xm-muse-glow"></span>' +
          '<img class="xm-muse" src="/assets/muse/muse-santa-lights.webp" width="270" height="400" alt="" decoding="async">' +
        '</div>' +
        '<h2 class="xm-title" id="xm-title"><span class="xm-word">Merry Christmas</span></h2>' +
        '<p class="xm-lead" id="xm-lead">Wishing you and your family a warm, joyful Christmas, and a new year full of good health, happy moments and plenty of rewards on your cards.</p>' +
        '<p class="xm-sign"><strong>Abhishek Meena</strong>avhishek.in</p>' +
        '<button type="button" class="xm-cta" data-xm-close>Thank you</button>' +
      '</div>';

    root.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-xm-close]')) close();
    });

    lastFocus = document.activeElement;
    document.body.appendChild(root);
    document.documentElement.classList.add('xm-lock');
    document.addEventListener('keydown', onKey, true);
    markSeen(); // counts as seen even if they navigate away without closing
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (!root) return;
        root.classList.add('is-open');
        var card = root.querySelector('.xm-card');
        if (card) { try { card.focus({ preventScroll: true }); } catch (e) { card.focus(); } }
      });
    });
  }

  function start() { setTimeout(open, forced ? 300 : 1100); }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
})();
