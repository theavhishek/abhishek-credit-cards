/* Homepage Explore section: starts the tile animations only while the section is on
   screen, plays the entrance once, and moves the Loan EMI gauge through a few rates
   (EMI on ₹10 lakh over 5 years, worked out with the standard reducing-balance formula). */
(() => {
  const root = document.querySelector("[data-ex]");
  if (!root) return;

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const needle = root.querySelector("[data-ex-needle]");
  const segs = [...root.querySelectorAll(".ex-segs path")];
  const rateEl = root.querySelector("[data-ex-rate]");
  const emiEl = root.querySelector("[data-ex-emi]");

  const PRINCIPAL = 1000000;
  const MONTHS = 60;
  const MIN = 8;
  const MAX = 16;
  const RATES = [10.5, 8.75, 14, 12];
  const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

  const emiFor = (rate) => {
    const r = rate / 1200;
    const f = Math.pow(1 + r, MONTHS);
    return (PRINCIPAL * r * f) / (f - 1);
  };

  let shown = emiFor(RATES[0]);
  let raf = 0;
  const tween = (to) => {
    cancelAnimationFrame(raf);
    const from = shown;
    if (still) {
      shown = to;
      emiEl.textContent = `₹${inr.format(Math.round(to))}/mo`;
      return;
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / 1000, 1);
      shown = from + (to - from) * (1 - Math.pow(1 - t, 3));
      emiEl.textContent = `₹${inr.format(Math.round(shown))}/mo`;
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const setRate = (rate) => {
    const value = (rate - MIN) / (MAX - MIN);
    if (needle) needle.style.setProperty("--ex-angle", `${-90 + value * 180}deg`);
    segs.forEach((seg, i) => seg.classList.toggle("is-lit", value * segs.length > i + 0.15));
    if (rateEl) rateEl.textContent = `₹10 lakh · ${rate}% · 5 yrs`;
    if (emiEl) tween(emiFor(rate));
  };

  // Gauge starts low and swings up to the first rate when the section is first seen.
  if (!("IntersectionObserver" in window)) {
    root.dataset.inview = "true";
    return;
  }
  if (needle) needle.style.setProperty("--ex-angle", "-68deg");
  segs.forEach((seg) => seg.classList.remove("is-lit"));

  root.classList.add("ex-js");
  let timer = 0;
  let first = 0;
  let index = 0;

  const startGauge = () => {
    first = window.setTimeout(() => setRate(RATES[index]), 350);
    if (still) return;
    timer = window.setInterval(() => {
      index = (index + 1) % RATES.length;
      setRate(RATES[index]);
    }, 2700);
  };
  const stopGauge = () => {
    window.clearTimeout(first);
    window.clearInterval(timer);
  };

  new IntersectionObserver(([entry]) => {
    root.dataset.inview = String(entry.isIntersecting);
    if (entry.isIntersecting) {
      root.dataset.seen = "";
      startGauge();
    } else {
      stopGauge();
    }
  }, { threshold: root.hasAttribute("data-ex-tall") ? 0 : 0.12 }).observe(root);
})();

/* Homepage About panel: same on-screen switch as Explore, plus a one-time count-up of
   the card and bank numbers (final values come from home.js / the baked HTML). */
(() => {
  const root = document.querySelector("[data-about]");
  if (!root || !("IntersectionObserver" in window)) { root && root.setAttribute("data-seen", ""); return; }
  if (root.classList.contains("ex-root")) root.classList.add("ex-js");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let counted = false;
  const countUp = () => {
    if (counted || still) return;
    counted = true;
    root.querySelectorAll("[data-count]").forEach((el) => {
      const end = parseInt(el.textContent, 10);
      if (!end) return;
      const start = performance.now();
      const step = (now) => {
        const t = Math.min((now - start) / 1200, 1);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - t, 3))));
        if (t < 1) requestAnimationFrame(step); else el.textContent = String(end);
      };
      requestAnimationFrame(step);
    });
  };
  new IntersectionObserver(([e]) => {
    root.dataset.inview = String(e.isIntersecting);
    if (e.isIntersecting) { root.setAttribute("data-seen", ""); countUp(); }
  }, { threshold: 0.2 }).observe(root);
})();
