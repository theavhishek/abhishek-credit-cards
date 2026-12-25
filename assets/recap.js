/* Monthly recap: type filters on the article (/recap/<month>-<year>) and "in N days" countdowns there and on /recap.
   The pages read fine without it; this only adds the filter buttons' behaviour and the countdown text.
   /recap links to an article already filtered: /recap/november-2026#show-devaluation. */
(() => {
  const buttons = [...document.querySelectorAll(".rc-filter")];
  const items = [...document.querySelectorAll(".rc-item")];
  const periods = [...document.querySelectorAll(".rc-period")];
  const note = document.querySelector(".rc-filter-note");
  const apply = (filter) => {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === filter)));
    items.forEach((li) => { li.hidden = filter !== "all" && li.dataset.kind !== filter; });
    periods.forEach((sec) => {
      const shown = sec.querySelectorAll(".rc-item:not([hidden])").length;
      sec.hidden = shown === 0;
      const count = sec.querySelector(".rc-count");
      if (count) count.textContent = `${shown} ${shown === 1 ? "change" : "changes"}`;
    });
    if (note) {
      const btn = buttons.find((b) => b.dataset.filter === filter);
      note.hidden = filter === "all";
      note.textContent = filter === "all" ? "" : `Showing ${btn.querySelector("span").textContent.toLowerCase()} only.`;
    }
  };
  buttons.forEach((b) => b.addEventListener("click", () => {
    const filter = b.getAttribute("aria-pressed") === "true" && b.dataset.filter !== "all" ? "all" : b.dataset.filter;
    apply(filter);
  }));
  const applyHash = () => {
    const wanted = /^#show-([a-z]+)$/.exec(location.hash);
    if (!wanted || !buttons.some((b) => b.dataset.filter === wanted[1])) return;
    apply(wanted[1]);
    document.getElementById("glance")?.scrollIntoView();
  };
  applyHash();
  addEventListener("hashchange", applyHash);

  // Countdown, in Indian time: "Today", "Tomorrow", "In 5 days", "Started".
  const todayIST = () => {
    const now = new Date(Date.now() + 330 * 60 * 1000);
    return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  };
  const today = todayIST();
  document.querySelectorAll("[data-countdown]").forEach((el) => {
    const [y, m, d] = el.dataset.countdown.split("-").map(Number);
    if (!y) return;
    const days = Math.round((Date.UTC(y, m - 1, d) - today) / 864e5);
    el.textContent = days > 1 ? `In ${days} days` : days === 1 ? "Tomorrow" : days === 0 ? "Today" : "Started";
    el.dataset.state = days > 7 ? "later" : days >= 0 ? "soon" : "past";
  });
})();
