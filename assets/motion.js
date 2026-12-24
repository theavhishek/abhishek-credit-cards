/* Motion layer: theme-switch reveal and scroll reveal. Styles live in motion.css. */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const easeOut = "cubic-bezier(0.23, 1, 0.32, 1)";

  // UI sounds (assets/ui-sounds.js, cuelume): loaded once the page is idle, so they
  // never hold up first paint. Nothing plays until the visitor clicks or types.
  const loadSounds = () => import("/assets/ui-sounds.js?v=1").catch(() => {});
  if (!navigator.connection?.saveData) {
    addEventListener("load", () => {
      if ("requestIdleCallback" in window) requestIdleCallback(loadSounds, { timeout: 3000 });
      else setTimeout(loadSounds, 1200);
    }, { once: true });
  }

  // Faster page opens: when the pointer rests on a link to another page here (or a finger goes
  // down on it), Chrome and Edge fetch that page ahead of the click. Prefetch, not prerender:
  // the page's scripts don't run early, so analytics only counts real visits.
  if (HTMLScriptElement.supports?.("speculationrules")) {
    const rules = document.createElement("script");
    rules.type = "speculationrules";
    rules.textContent = JSON.stringify({
      prefetch: [{
        where: {
          and: [
            { href_matches: "/*" },
            // Files, the API and the short apply links (redirects to a bank) are never fetched early.
            { not: { href_matches: ["/api/*", "/assets/*", "/*.xml", "/apply-*", "/*-ltf"] } },
            { not: { selector_matches: "[target=_blank], [download], [rel~=sponsored]" } },
          ],
        },
        eagerness: "moderate",
      }],
    });
    document.head.append(rules);
  }

  // Card picture morph: opening a review from its tile, the card picture travels from the tile to
  // the top of the review, and back again with the Back button. The review side is named in
  // motion.css; this names the tile. Browsers without page transitions just open the page.
  if ("onpageswap" in window && !reduceMotion.matches) {
    const inView = (el) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.bottom > 0 && box.top < innerHeight;
    };
    const pathOf = (url) => { try { return new URL(url, location.href).pathname.replace(/\.html$/, ""); } catch { return ""; } };
    const isReview = (path) => /^\/(card-reviews|bank-accounts)\/./.test(path);
    const tileArt = (path, links) => {
      for (const link of links) {
        const img = pathOf(link.href) === path && link.querySelector("img");
        if (img && img.complete && img.naturalWidth && inView(img)) return img;
      }
      return null;
    };
    let clicked = null;
    let named = null;
    const name = (el, value) => { named = el; el.style.viewTransitionName = value; };
    const clear = () => { if (named) named.style.viewTransitionName = ""; named = null; };

    document.addEventListener("click", (event) => { clicked = event.target.closest?.("a[href]") ?? null; }, true);
    addEventListener("pageswap", (event) => {
      if (!event.viewTransition) return;
      clear();
      const hero = document.querySelector(".rv-hero-card > img");
      // Leaving a review after scrolling past its picture: let the page change without it.
      if (hero && !inView(hero)) name(hero, "none");
      const to = pathOf(event.activation?.entry?.url ?? "");
      if (hero || !clicked || !isReview(to)) return;
      const art = tileArt(to, [clicked]);
      if (art) name(art, "card-art");
    });
    addEventListener("pagereveal", (event) => {
      clear(); // a page restored by Back still carries the name it left with
      const from = pathOf(window.navigation?.activation?.from?.url ?? "");
      if (!event.viewTransition || document.querySelector(".rv-hero-card") || !isReview(from)) return;
      const art = tileArt(from, document.querySelectorAll("main a[href]"));
      if (!art) return;
      name(art, "card-art");
      event.viewTransition.finished.finally(clear);
    });
  }

  // Pictures that finish loading while you're looking at them fade in instead of popping in.
  if (!reduceMotion.matches) {
    document.addEventListener("load", (event) => {
      const img = event.target;
      if (!(img instanceof HTMLImageElement) || img.loading !== "lazy" || img.clientWidth < 120) return;
      const box = img.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      img.animate({ opacity: [0, getComputedStyle(img).opacity] }, { duration: 320, easing: easeOut });
    }, true);
  }

  // Theme switch: each page applies the theme in its own change handler. Catch the
  // change first and replay it inside a view transition, so the new theme grows out
  // of the switch instead of snapping.
  let replaying = false;
  document.addEventListener("change", (event) => {
    const input = event.target;
    if (replaying || input?.id !== "themeSwitch") return;
    if (!document.startViewTransition || reduceMotion.matches) return;

    event.stopPropagation();
    const box = input.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    root.classList.add("mo-theme-vt");
    const transition = document.startViewTransition(() => {
      replaying = true;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      replaying = false;
    });
    transition.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 500, easing: easeOut, pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {});
    transition.finished.finally(() => root.classList.remove("mo-theme-vt"));
  }, true);

  // Phone tab bar: shrink to icons while scrolling down, bring the labels back on the
  // way up or near the top. Styles live in header.css (.nav-compact).
  const tabBar = document.querySelector("body.unified-navbar .topbar-links");
  const phone = window.matchMedia("(max-width: 640px)");
  if (tabBar) {
    let lastY = scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = Math.max(scrollY, 0);
      const delta = y - lastY;
      if (!phone.matches || y < 80) root.classList.remove("nav-compact");
      else if (delta > 6) root.classList.add("nav-compact");
      else if (delta < -6) root.classList.remove("nav-compact");
      else return;
      lastY = y;
    };
    addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    phone.addEventListener("change", update);
    // Reaching for the bar (or tabbing into it) always shows the labels.
    tabBar.addEventListener("focusin", () => root.classList.remove("nav-compact"));
  }

  // Explore sheet (#navTools): a native popover. Phones open it from the tab bar, wider
  // screens from the Explore button in the bar, where it drops down under the button. Browsers without popover support get a plain toggle.
  const toolsSheet = document.getElementById("navTools");
  const toolsButtons = document.querySelectorAll(".nav-tools-toggle, .nav-tools-menu");
  if (toolsSheet && toolsButtons.length) {
    const place = () => {
      const button = document.querySelector(".nav-tools-menu");
      if (phone.matches || !button) return;
      const rect = button.getBoundingClientRect();
      const bar = button.closest(".topbar-shell")?.getBoundingClientRect() ?? rect;
      toolsSheet.style.setProperty("--nav-menu-top", `${Math.round(bar.bottom + 8)}px`);
      toolsSheet.style.setProperty("--nav-menu-left", `${Math.max(12, Math.round(rect.left - 6))}px`);
    };
    toolsSheet.addEventListener("beforetoggle", event => { if (event.newState === "open") place(); });
    // Desktop with a mouse: the menu also opens when the pointer rests on Explore, and closes a moment
    // after it leaves both the button and the menu. A click while hover-opened keeps it open.
    const hoverMenu = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 641px)");
    const menuButton = document.querySelector(".nav-tools-menu");
    if (menuButton && HTMLElement.prototype.hasOwnProperty("popover")) {
      let openTimer = 0, closeTimer = 0, hoverOpened = false;
      const isOpen = () => toolsSheet.matches(":popover-open");
      const enter = () => {
        if (!hoverMenu.matches) return;
        clearTimeout(closeTimer);
        if (!isOpen()) openTimer = setTimeout(() => { try { toolsSheet.showPopover({ source: menuButton }); } catch { try { toolsSheet.showPopover(); } catch {} } hoverOpened = true; }, 80);
      };
      const leave = () => {
        clearTimeout(openTimer);
        if (hoverMenu.matches && hoverOpened) closeTimer = setTimeout(() => { if (isOpen()) toolsSheet.hidePopover(); }, 220);
      };
      [menuButton, toolsSheet].forEach(el => { el.addEventListener("pointerenter", enter); el.addEventListener("pointerleave", leave); });
      menuButton.addEventListener("click", event => {
        clearTimeout(openTimer);
        if (hoverOpened && isOpen()) { event.preventDefault(); hoverOpened = false; }
      });
      toolsSheet.addEventListener("toggle", event => { if (event.newState === "closed") hoverOpened = false; });
    }
    addEventListener("resize", () => { if (toolsSheet.matches(".is-open")) place(); try { if (toolsSheet.matches(":popover-open")) toolsSheet.hidePopover(); } catch {} });
    if (!HTMLElement.prototype.hasOwnProperty("popover")) {
      const setOpen = open => {
        if (open) place();
        toolsSheet.classList.toggle("is-open", open);
        toolsButtons.forEach(button => button.setAttribute("aria-expanded", String(open)));
      };
      setOpen(false);
      toolsButtons.forEach(button => button.addEventListener("click", event => { event.stopPropagation(); setOpen(!toolsSheet.classList.contains("is-open")); }));
      document.addEventListener("click", event => { if (!toolsSheet.contains(event.target)) setOpen(false); });
      document.addEventListener("keydown", event => { if (event.key === "Escape") setOpen(false); });
    }
  }

  // Shotcraft "digit roll": a running total rolls up like an odometer the first time it
  // scrolls into view, digit by digit from the left. Screen readers get the plain value.
  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    document.querySelectorAll(".lp-total-v").forEach((el) => {
      const value = el.textContent.trim();
      if (!/\d/.test(value)) return;
      const roll = document.createElement("span");
      roll.className = "mo-roll";
      roll.setAttribute("aria-hidden", "true");
      const strips = [];
      for (const ch of value) {
        if (/\d/.test(ch)) {
          const cell = document.createElement("span");
          cell.className = "mo-roll-d";
          const strip = document.createElement("span");
          strip.className = "mo-roll-s";
          for (let n = 0; n < 20; n += 1) {
            const digit = document.createElement("span");
            digit.textContent = n % 10;
            strip.appendChild(digit);
          }
          strip.style.setProperty("--d", strips.length);
          strip.dataset.to = ch;
          cell.appendChild(strip);
          roll.appendChild(cell);
          strips.push(strip);
        } else {
          roll.appendChild(document.createTextNode(ch));
        }
      }
      const label = document.createElement("span");
      label.className = "sr-only";
      label.textContent = value;
      el.replaceChildren(label, roll);
      const seen = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        strips.forEach((strip) => strip.style.setProperty("--to", 10 + Number(strip.dataset.to)));
      }, { threshold: 0.6 });
      seen.observe(el);
    });
  }

  // Shotcraft "sheen": one soft band of light crosses the review card image once,
  // once the hero has settled and the card is on screen. Never repeats; skipped with reduced motion.
  const sheenCard = document.querySelector(".rv-hero-card");
  if (sheenCard?.querySelector("img") && !reduceMotion.matches) {
    const sheen = document.createElement("span");
    sheen.className = "mo-sheen";
    sheen.setAttribute("aria-hidden", "true");
    sheenCard.appendChild(sheen);
    sheen.addEventListener("animationend", () => sheen.remove());
    const play = () => setTimeout(() => sheen.classList.add("is-on"), Math.max(250, 1100 - performance.now()));
    if ("IntersectionObserver" in window) {
      // On phones the card sits below the fold: wait until it is actually seen.
      const seen = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        play();
      }, { threshold: 0.6 });
      seen.observe(sheen);
    } else play();
  }

  // Bottom-edge blur band (styled in polish.css): decorative, so hidden from assistive tech.
  const edge = document.createElement("div");
  edge.className = "pl-edge-blur";
  edge.setAttribute("aria-hidden", "true");
  edge.innerHTML = "<span></span><span></span>";
  document.body.appendChild(edge);

  // Review hero card: the image leans toward the pointer on a light spring, with a
  // glare that follows. Decorative only, so fine pointers only and never with reduced motion.
  const tiltCard = document.querySelector(".rv-hero-card");
  const tiltImage = tiltCard?.querySelector("img");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (tiltImage && finePointer.matches && !reduceMotion.matches) {
    tiltCard.classList.add("pl-tilt");
    const glare = document.createElement("span");
    glare.className = "pl-glare";
    glare.setAttribute("aria-hidden", "true");
    tiltCard.appendChild(glare);

    const state = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, s: 1, vs: 0, ts: 1 };
    let frame = 0;
    const step = () => {
      // Spring: stiffness 0.08, damping 0.78 per frame; a little give, no wobble.
      for (const [p, v, t] of [["x", "vx", "tx"], ["y", "vy", "ty"], ["s", "vs", "ts"]]) {
        state[v] = (state[v] + (state[t] - state[p]) * 0.08) * 0.78;
        state[p] += state[v];
      }
      tiltImage.style.transform =
        `perspective(900px) rotateX(${state.y * -6}deg) rotateY(${state.x * 8}deg) scale(${state.s})`;
      const moving = [state.vx, state.vy, state.vs].some((v) => Math.abs(v) > 0.0005) ||
        Math.abs(state.tx - state.x) > 0.001 || Math.abs(state.ty - state.y) > 0.001;
      frame = moving ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(step); };

    tiltImage.addEventListener("pointermove", (event) => {
      const box = tiltImage.getBoundingClientRect();
      const px = (event.clientX - box.left) / box.width;
      const py = (event.clientY - box.top) / box.height;
      state.tx = px - 0.5;
      state.ty = py - 0.5;
      state.ts = 1.06;
      glare.style.setProperty("--gx", `${px * 100}%`);
      glare.style.setProperty("--gy", `${py * 100}%`);
      tiltCard.classList.add("is-tilting");
      kick();
    });
    tiltImage.addEventListener("pointerleave", () => {
      state.tx = 0;
      state.ty = 0;
      state.ts = 1;
      tiltCard.classList.remove("is-tilting");
      kick();
    });
  }

  // Theme switch runway lights: swap the box-shadow loop (a repaint every frame on every page)
  // for three opacity-faded dots that look the same. Styles in plane-switch-home.css.
  document.querySelectorAll(".plane-switch").forEach((sw) => {
    const track = sw.querySelector("input + div");
    if (!track || sw.classList.contains("ps-lit")) return;
    // Keep each page's own speed (2s, or 8s where inner-page-refinement.css slows it), and
    // leave the switch alone where the loop is off (reduced motion).
    const lights = getComputedStyle(track, "::after");
    if (lights.animationName === "none") return;
    for (let i = 0; i < 3; i += 1) {
      const dot = document.createElement("span");
      dot.className = `ps-light ps-l${i}`;
      dot.setAttribute("aria-hidden", "true");
      dot.style.animationDuration = lights.animationDuration;
      track.insertBefore(dot, track.firstChild);
    }
    sw.classList.add("ps-lit");
  });

  // Entrance animations that only say where they start (hero headline, copy, card, the deals
  // bar's new face and digits) end on the element's own style, but a finished animation that
  // still "fills" keeps its own compositor layer and makes the page re-layer on every scroll.
  // Once one has finished, drop it: the element looks exactly the same.
  const settled = new Set(["pl-hero-in", "pl-panel-in", "db-rise", "db-digit-in", "db-fade"]);
  const settle = (anim) => {
    if (anim.playState === "finished" && settled.has(anim.animationName)) anim.cancel();
  };
  addEventListener("animationend", (event) => {
    if (!settled.has(event.animationName)) return;
    event.target.getAnimations().forEach(settle);
  }, true);
  addEventListener("load", () => setTimeout(() => document.getAnimations().forEach(settle), 1200), { once: true });

  // Looping animations (sheens, spins, pulses, the hero wall) keep the browser repainting every
  // frame, even after they scroll out of sight. Hold each loop while its element is off screen
  // and let it carry on when it comes back, so nothing looks different but the page stays quiet.
  // The hold is a data attribute (rule in motion.css), so pages that pause loops with
  // animation-play-state (hover, in-view) keep working. New loops are picked up every few seconds.
  if ("IntersectionObserver" in window && document.getAnimations) {
    const watched = new WeakSet();
    const away = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.toggleAttribute("data-mo-away", !entry.isIntersecting);
    }, { rootMargin: "120px 0px" });
    const scan = () => {
      for (const anim of document.getAnimations()) {
        const el = anim.effect?.target;
        if (!el || watched.has(el) || anim.effect.getTiming().iterations !== Infinity) continue;
        if (el.closest("#navbarShell, .pl-edge-blur")) continue; // always on screen
        watched.add(el);
        away.observe(el);
      }
    };
    addEventListener("load", () => {
      scan();
      setInterval(() => { if (document.visibilityState === "visible") scan(); }, 3000);
    }, { once: true });
  }

  // Scroll reveal: only content that starts below the fold, once, with a short stagger.
  if (!("IntersectionObserver" in window)) return;
  const selectors = [
    ".sp-guide-head", ".sp-guide-steps > li",
    ".py-safety-head", ".py-tips > li", ".py-safety > .py-verify", ".py-bbps",
    ".rv-calc", ".up-article-figure", ".rv-article > section", ".rv-article > aside",
    ".wa-follow:not(.hm-follow)", // the home page has its own scroll-linked reveal
  ];
  const fold = innerHeight;
  const targets = [...new Set(document.querySelectorAll(selectors.join(",")))]
    .filter((el) => el.getBoundingClientRect().top > fold);
  if (!targets.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry, index) => {
      const el = entry.target;
      observer.unobserve(el);
      el.style.setProperty("--mo-delay", `${Math.min(index, 4) * 60}ms`);
      el.classList.add("is-in");
      const done = (event) => {
        if (event.target !== el || event.propertyName !== "opacity") return;
        el.removeEventListener("transitionend", done);
        el.classList.remove("mo-reveal", "is-in");
        el.style.removeProperty("--mo-delay");
      };
      el.addEventListener("transitionend", done);
    });
  }, { rootMargin: "0px 0px -8% 0px" });

  targets.forEach((el) => {
    el.classList.add("mo-reveal");
    observer.observe(el);
  });
})();
