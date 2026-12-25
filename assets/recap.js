/* Monthly recap: bank and type filters plus the share button on the article (/recap/<month>-<year>),
   and "in N days" countdowns there and on /recap. The pages read fine without it.
   Links can open an article already filtered:
   /recap/november-2026#show-devaluation, #bank-hdfc or #show-devaluation.bank-hdfc */
(() => {
  const list = document.querySelector(".rc-list");
  if (list) {
    const root = document.querySelector(".rc-log");
    const items = [...list.querySelectorAll(".rc-item")];
    const periods = [...list.querySelectorAll(".rc-period")];
    const chips = [...root.querySelectorAll(".rc-chip")];
    const banks = [...root.querySelectorAll(".rc-bank")];
    const select = root.querySelector("[data-bank-select]");
    const status = list.querySelector("[role=status]");
    const clear = list.querySelector("[data-clear]");
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const state = { kind: "all", bank: "" };
    const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
    const count = (kind, bank) => items.filter((li) => (kind === "all" || li.dataset.kind === kind) && (!bank || li.dataset.bank === bank)).length;

    const render = () => {
      const { kind, bank } = state;
      items.forEach((li) => { li.hidden = (kind !== "all" && li.dataset.kind !== kind) || (!!bank && li.dataset.bank !== bank); });
      periods.forEach((sec) => {
        const n = sec.querySelectorAll(".rc-item:not([hidden])").length;
        sec.hidden = n === 0;
        sec.querySelector(".rc-count").textContent = plural(n, "change", "changes");
      });
      // Each filter shows what the other one leaves, so no tap ends in an empty list.
      chips.forEach((chip) => {
        const n = count(chip.dataset.filter, bank);
        chip.querySelector("b").textContent = n;
        chip.disabled = n === 0;
        chip.setAttribute("aria-pressed", String(chip.dataset.filter === kind));
      });
      banks.forEach((button) => {
        button.disabled = count(kind, button.dataset.bank) === 0;
        button.setAttribute("aria-pressed", String(button.dataset.bank === bank));
      });
      [...select.options].forEach((option) => { option.disabled = !!option.value && count(kind, option.value) === 0; });
      select.value = bank;
      select.parentElement.classList.toggle("is-set", !!bank);
      const filtered = kind !== "all" || !!bank;
      const chip = chips.find((c) => c.dataset.filter === kind);
      const name = bank ? `${banks.find((b) => b.dataset.bank === bank).querySelector(".rc-bank-name").textContent} ` : "";
      const n = count(kind, bank);
      clear.hidden = !filtered;
      status.textContent = filtered ? `${n} ${name}${n === 1 ? chip.dataset.one || "change" : chip.dataset.many || "changes"}` : "";
    };

    const set = (next, { jump = false } = {}) => {
      Object.assign(state, next);
      render();
      // Bring the chosen type into view in its own row (phones swipe it sideways).
      const row = root.querySelector(".rc-chips");
      const on = chips.find((c) => c.dataset.filter === state.kind);
      row.scrollTo({ left: on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: still.matches ? "instant" : "smooth" });
      const parts = [state.kind !== "all" && `show-${state.kind}`, state.bank && `bank-${state.bank}`].filter(Boolean);
      history.replaceState(history.state, "", parts.length ? `#${parts.join(".")}` : location.pathname + location.search);
      // Deep in the list, a filter would leave you below its end: go back to its first row.
      const pinned = root.querySelector(".rc-bar").getBoundingClientRect().bottom;
      if (jump || list.getBoundingClientRect().top < Math.min(pinned, 150) - 4) list.scrollIntoView({ behavior: "instant" });
      if (!still.matches) list.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" });
    };

    chips.forEach((chip) => chip.addEventListener("click", () => {
      const kind = chip.dataset.filter;
      set({ kind: kind === state.kind ? "all" : kind });
    }));
    banks.forEach((button) => button.addEventListener("click", () => {
      set({ bank: button.dataset.bank === state.bank ? "" : button.dataset.bank });
    }));
    select.addEventListener("change", () => set({ bank: select.value }));
    clear.addEventListener("click", () => {
      set({ kind: "all", bank: "" });
      chips[0].focus({ preventScroll: true });
    });

    const fromHash = () => {
      const kind = /(?:^#|\.)show-([a-z]+)/.exec(location.hash)?.[1];
      const bank = /(?:^#|\.)bank-([a-z0-9-]+)/.exec(location.hash)?.[1];
      if (!kind && !bank) return;
      const next = {
        kind: chips.some((c) => c.dataset.filter === kind) ? kind : "all",
        bank: banks.some((b) => b.dataset.bank === bank) ? bank : "",
      };
      if (count(next.kind, next.bank) === 0) next.kind = "all";
      set(next, { jump: true });
    };
    fromHash();
    addEventListener("hashchange", fromHash);
  }

  // Share: the phone's own share sheet, or copy the link where there is none.
  document.querySelectorAll("[data-share]").forEach((button) => {
    if (!navigator.share && !navigator.clipboard) return;
    button.hidden = false;
    const label = button.querySelector("span");
    button.addEventListener("click", async () => {
      const { share: url, title } = button.dataset;
      try {
        if (navigator.share) { await navigator.share({ title, url }); return; }
        await navigator.clipboard.writeText(url);
        button.classList.add("is-told"); // phones show only the icon until there is something to say
        label.textContent = "Link copied";
        setTimeout(() => { label.textContent = "Share"; button.classList.remove("is-told"); }, 2000);
      } catch (error) {
        if (error.name === "AbortError") return;
        button.classList.add("is-told");
        label.textContent = "Couldn’t share";
      }
    });
  });

  // Countdown, in Indian time: "Today", "Tomorrow", "In 5 days". Past dates are left to assets/lifecycle.js.
  const now = new Date(Date.now() + 330 * 60 * 1000);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  document.querySelectorAll("[data-countdown]").forEach((el) => {
    const [y, m, d] = el.dataset.countdown.split("-").map(Number);
    if (!y) return;
    const days = Math.round((Date.UTC(y, m - 1, d) - today) / 864e5);
    el.textContent = days > 1 ? `In ${days} days` : days === 1 ? "Tomorrow" : days === 0 ? "Today" : "";
    el.dataset.state = days > 7 ? "later" : days >= 0 ? "soon" : "past";
  });
})();
