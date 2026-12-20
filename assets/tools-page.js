/* /tools: live countdown on the CRED and slice deals tile. CRED's Deal of the Day
   runs 00:00–23:59 IST, so this counts down to the next midnight in India. */
(() => {
  const el = document.querySelector("[data-tl-countdown]");
  if (!el) return;
  const pad = (n) => String(n).padStart(2, "0");
  const tick = () => {
    const ist = Date.now() + 5.5 * 3600 * 1000;
    const left = 86400 - Math.floor((ist / 1000) % 86400);
    el.textContent = `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
  };
  tick();
  setInterval(tick, 1000);
})();
