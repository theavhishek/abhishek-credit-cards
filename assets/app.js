(() => {
  const $ = (s) => document.querySelector(s);
  const source = window.PORTFOLIO_DATA || { meta: {}, cards: [] };
  const cards = source.cards || [];
  const esc = (v = "") => String(v).replace(/[&<>"']/g, m => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  }[m]));

  const root = document.documentElement;
  const themeSwitch = $("#themeSwitch");

  function setTheme(theme, persist = true) {
    const dark = theme === "dark";
    root.dataset.theme = theme;
    if (themeSwitch) {
      themeSwitch.checked = !dark;
      themeSwitch.setAttribute("aria-label", dark ? "Switch to day mode" : "Switch to night mode");
    }
    document.querySelectorAll('meta[name="theme-color"]').forEach(m => {
      m.setAttribute("content", dark ? "#0a0b0c" : "#fafafa");
    });
    if (persist) localStorage.setItem("abhishek-card-stack-theme", theme);
  }
  setTheme(root.dataset.theme || "light", false);
  themeSwitch?.addEventListener("change", () => setTheme(themeSwitch.checked ? "light" : "dark"));

  const navbarShell = $("#navbarShell") || document.querySelector(".topbar-shell");
  if (navbarShell) {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          navbarShell.classList.toggle("scrolled", window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
  }

  const bankLogoFiles = {
    "Axis Bank":"utib.svg","Kotak Mahindra Bank":"kkbk.svg","SBI Card":"sbin.svg",
    "IDFC FIRST Bank":"idfb.svg","ICICI Bank":"icic.svg","BOBCARD":"barb.svg","Scapia":"scapia.webp",
    "YES BANK":"yesb.svg","HDFC Bank":"hdfc.svg","Punjab National Bank":"punb.svg",
    "Indian Bank":"idib.svg","Bank of India":"bkid.svg","Canara Bank":"cnrb.svg",
    "OneCard":"onecard.svg","RBL Bank":"ratn.svg","IndusInd Bank":"indb.svg",
    "AU Small Finance Bank":"aubl.svg","HSBC India":"hsbc.svg",
    "American Express":"americanexpress.svg","Unity Small Finance Bank":"unity-custom.png",
    "CSB Bank":"csbk.svg","Equitas Small Finance Bank":"esfb.svg","SBM Bank India":"sbm.png","slice Small Finance Bank":"slice.webp"
  };
  const bankShort = {
    "Axis Bank":"AXIS","Kotak Mahindra Bank":"KOTAK","SBI Card":"SBI CARD","IDFC FIRST Bank":"IDFC FIRST",
    "ICICI Bank":"ICICI","BOBCARD":"BOBCARD","Scapia":"SCAPIA","YES BANK":"YES BANK","HDFC Bank":"HDFC",
    "Punjab National Bank":"PNB","Indian Bank":"INDIAN BANK","Bank of India":"BOI","Canara Bank":"CANARA",
    "OneCard":"ONECARD","RBL Bank":"RBL","IndusInd Bank":"INDUSIND","Equitas Small Finance Bank":"EQUITAS",
    "AU Small Finance Bank":"AU SFB","HSBC India":"HSBC","American Express":"AMEX","SBM Bank India":"SBM",
    "Unity Small Finance Bank":"UNITY","CSB Bank":"CSB","slice Small Finance Bank":"SLICE"
  };

  // Real card pictures (assets/card-thumbs/<name>.webp, 192x121, landscape).
  // Only the exact card belongs here; a card without one shows its bank logo.
  const cardThumbs = {
    "axis-bank-flipkart-01":"axis-flipkart",
    "axis-bank-cashback-02":"axis-cashback",
    "axis-bank-airtel-03":"axis-airtel",
    "axis-bank-cashback-04":"axis-cashback",
    "axis-bank-privilege-05":"axis-privilege",
    "kotak-mahindra-bank-indianoil-07":"kotak-indianoil",
    "kotak-mahindra-bank-cashback-plus-08":"kotak-cashback-plus",
    "kotak-mahindra-bank-league-09":"kotak-league",
    "kotak-mahindra-bank-zen-10":"kotak-zen",
    "kotak-mahindra-bank-air-plus-51":"kotak-air-plus",
    "sbi-card-simplyclick-11":"sbi-simplyclick",
    "sbi-card-bpcl-12":"sbi-bpcl",
    "sbi-card-simplysave-13":"sbi-simplysave",
    "sbi-card-cashback-14":"sbi-cashback",
    "idfc-first-bank-first-millennia-16":"idfc-first-millennia",
    "idfc-first-bank-first-power-plus-17":"idfc-first-power-plus",
    "idfc-first-bank-swyp-18":"idfc-first-swyp",
    "idfc-first-bank-hello-cashback-19":"idfc-first-hello-cashback",
    "icici-bank-amazon-pay-20":"icici-amazon-pay",
    "icici-bank-platinum-21":"icici-platinum",
    "icici-bank-coral-22":"icici-coral",
    "icici-bank-rubyx-23":"icici-rubyx",
    "icici-bank-rubyx-24":"icici-rubyx",
    "bobcard-cashback-25":"bobcard-cashback",
    "bobcard-hpcl-energie-26":"bobcard-hpcl-energie",
    "scapia-bobcard-visa-52":"scapia",
    "scapia-bobcard-rupay-53":"scapia",
    "yes-bank-elite-plus-27":"yes-elite-plus",
    "yes-bank-virtual-28":"yes-virtual",
    "hdfc-bank-millennia-29":"hdfc-millennia",
    "hdfc-bank-swiggy-30":"hdfc-swiggy",
    "hdfc-bank-virtual-31":"hdfc-virtual",
    "hdfc-bank-tata-neu-plus-32":"hdfc-tata-neu-plus",
    "hdfc-bank-phonepe-ultimo-54":"hdfc-phonepe-ultimo",
    "punjab-national-bank-select-33":"pnb-select",
    "punjab-national-bank-platinum-34":"pnb-platinum",
    "bank-of-india-select-36":"bank-of-india-select",
    "onecard-bob-backed-38":"onecard-bob-backed",
    "onecard-sib-backed-39":"onecard-bob-backed",
    "rbl-bank-icon-40":"rbl-icon",
    "rbl-bank-indianoil-xtra-41":"rbl-indianoil-xtra",
    "indusind-bank-platinum-42":"indusind-platinum",
    "equitas-small-finance-bank-selfe-43":"equitas-selfe",
    "au-small-finance-bank-xcite-ultra-44":"au-xcite-ultra",
    "au-small-finance-bank-instapay-45":"au-instapay",
    "hsbc-india-live-plus-46":"hsbc-live-plus",
    "american-express-platinum-travel-47":"amex-platinum-travel",
    "unity-small-finance-bank-roar-49":"unity-roar",
    "csb-bank-edge-plus-50":"csb-edge-plus",
    "slice-small-finance-bank-slice-55":"slice"
  };
  const networkMarks = {
    "Visa":'<img src="assets/bank-logos/visa.svg" alt="Visa" width="32" height="11">',
    "RuPay":'<img src="assets/bank-logos/rupay.svg" alt="RuPay" width="40" height="11">',
    "Amex":'<img src="assets/bank-logos/americanexpress.svg" alt="American Express" width="20" height="20">',
    "Mastercard":'<svg viewBox="0 0 32 20" width="26" height="16" role="img" aria-label="Mastercard"><circle cx="11" cy="10" r="9" fill="#eb001b"/><circle cx="21" cy="10" r="9" fill="#f79e1b"/><path d="M16 2.5a9 9 0 0 1 0 15 9 9 0 0 1 0-15z" fill="#ff5f00"/></svg>'
  };

  function logoMarkup(bankName) {
    const src = bankLogoFiles[bankName] ? `assets/bank-logos/${bankLogoFiles[bankName]}` : "";
    const fallback = (bankShort[bankName] || bankName).replace(/[^A-Za-z0-9]/g,"").slice(0,2).toUpperCase();
    if (!src) return `<span class="logo-fallback" style="display:grid">${esc(fallback)}</span>`;
    return `<img class="bank-logo" alt="" aria-hidden="true" src="${esc(src)}" loading="lazy" decoding="async"><span class="logo-fallback">${esc(fallback)}</span>`;
  }

  function installLogoFallbacks(scope = document) {
    scope.querySelectorAll(".bank-logo").forEach((img) => {
      if (img.dataset.logoBound) return;
      img.dataset.logoBound = "1";
      img.addEventListener("error", () => {
        img.hidden = true;
        const fallback = img.nextElementSibling;
        if (fallback) fallback.style.display = "grid";
      });
      if (img.complete && img.naturalWidth === 0) img.dispatchEvent(new Event("error"));
    });
  }

  const meta = source.meta || {};
  function formatUpdatedDate(str) {
    if (!str) return "Sep 2026";
    const months = {
      January:"Jan", February:"Feb", March:"Mar", April:"Apr", May:"May", June:"Jun",
      July:"Jul", August:"Aug", September:"Sep", October:"Oct", November:"Nov", December:"Dec"
    };
    return str.replace(/^[A-Za-z]+/, m => months[m] || m);
  }

  const setText = (id, value) => { const el = $(id); if (el) el.textContent = value; };
  setText("#updatedText", `Updated ${formatUpdatedDate(meta.updated || "September 2026")}`);
  setText("#year", new Date().getFullYear());

  setText("#statCards", cards.length);
  setText("#statBanks", new Set(cards.map(c => c.issuer || c.bank)).size);
  setText("#statRupay", cards.filter(c => c.network === "RuPay").length);
  setText("#statPartner", cards.filter(c => c.tag === "❤️").length);

  const bankFilter = $("#bankFilter");
  const networkFilter = $("#networkFilter");
  const search = $("#searchInput");
  // A search started elsewhere (for example the homepage) arrives as ?q=.
  const initialQuery = (new URLSearchParams(window.location.search).get("q") || "").trim();
  if (search && initialQuery) search.value = initialQuery;
  const board = $("#stackBoard");
  const empty = $("#emptyState");
  const count = $("#resultCount");
  const quickButtons = [...document.querySelectorAll("[data-quick]")];
  let quick = "all";

  [...new Set(cards.map(c => c.bank))].sort().forEach(name => {
    if (!bankFilter) return;
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    bankFilter.appendChild(option);
  });

  function feeInfo(card) {
    if (card.annualFee === "LTF") return {label:"LTF", cls:"fee-ltf", detail:"Lifetime free"};
    if (card.tag === "Paid") return {label:"Paid", cls:"fee-paid", detail:"Annual fee applicable"};
    if (card.annualFee === "Waiver" || card.tag === "Waiver") return {label:"Waiver", cls:"fee-waiver", detail:"Fee waiver available"};
    return {label:"—", cls:"fee-unknown", detail:"Fee not specified"};
  }

  function tags(card) {
    return `${card.tag === "❤️" ? '<span class="mini-tag partner-tag">Partner</span>' : ""}${card.tag === "Secured" ? '<span class="mini-tag secured-tag">Secured</span>' : ""}`;
  }

  function matchesQuick(card) {
    if (quick === "ltf") return card.annualFee === "LTF";
    if (quick === "rupay") return card.network === "RuPay";
    if (quick === "partner") return card.tag === "❤️";
    if (quick === "cashback") return card.rewardType === "Cashback";
    return true;
  }

  const bankAliases = {
    "Punjab National Bank":["pnb"],
    "SBI Card":["sbi"],
    "BOBCARD":["bob","bank of baroda"],
    "American Express":["amex"],
    "Standard Chartered Bank":["scb"],
    "IDFC FIRST Bank":["idfc"],
    "AU Small Finance Bank":["au","au sfb"],
    "Bank of India":["boi"],
    "State Bank of India":["sbi"]
  };

  const cardName = (card) => card.issuer ? card.issuer + " " + card.card : card.card;

  function filteredCards() {
    const q = (search?.value || "").trim().toLowerCase();
    return cards.filter(card => {
      const haystack = [card.bank,card.issuer,...(bankAliases[card.issuer || card.bank] || []),card.card,card.network,card.rewardType,card.annualFee,card.tag,...(card.bestFor||[]),cardName(card),card.network].filter(Boolean).join(" ").toLowerCase();
      return (!q || haystack.includes(q)) &&
        (!bankFilter || bankFilter.value === "all" || card.bank === bankFilter.value) &&
        (!networkFilter || networkFilter.value === "all" || card.network === networkFilter.value) &&
        matchesQuick(card);
    });
  }

  function groupCards(list) {
    const groups = [];
    list.forEach(card => {
      const last = groups[groups.length - 1];
      if (!last || last.bank !== card.bank) groups.push({bank:card.bank,cards:[card]});
      else last.cards.push(card);
    });
    return groups;
  }

  function splitGroups(groups) {
    if (groups.length < 2) return [groups, []];
    const left = [], right = [];
    let leftH = 0, rightH = 0;
    groups.forEach(g => {
      const h = 95 + g.cards.length * 68; // box, gap and row heights in px
      if (leftH <= rightH) {
        left.push(g);
        leftH += h;
      } else {
        right.push(g);
        rightH += h;
      }
    });
    return [left, right];
  }

  function cardArt(card) {
    const thumb = cardThumbs[card.id];
    if (!thumb) return `<span class="cs-art cs-art-logo">${logoMarkup(card.bank)}</span>`;
    return `<img class="cs-art" src="assets/card-thumbs/${thumb}.webp" alt="" width="72" height="45" loading="lazy" decoding="async">`;
  }

  function cardRow(card) {
    const fee = feeInfo(card);
    const network = card.network ? `<span class="cs-network cs-network-${esc(card.network.toLowerCase())}">${networkMarks[card.network] || esc(card.network)}</span>` : "<span></span>";
    return `<li class="cs-row">${cardArt(card)}<span class="cs-copy"><strong>${esc(cardName(card))}</strong><span class="cs-meta">${esc(card.rewardType||"Rewards")}${tags(card)}</span></span>${network}<span class="fee-pill ${fee.cls}" title="${fee.detail}">${fee.label}</span></li>`;
  }

  function bankGroup(group) {
    const short = bankShort[group.bank] || group.bank;
    return `<section class="cs-group"><header class="cs-group-head"><span class="bank-logo-wrap">${logoMarkup(group.bank)}</span><span class="cs-bank"><strong>${esc(group.bank)}</strong><span>${group.cards.length} ${group.cards.length===1?"card":"cards"}</span></span><span class="cs-short">${esc(short)}</span></header><ul>${group.cards.map(cardRow).join("")}</ul></section>`;
  }

  function render({ initial = false, animate = !initial } = {}) {
    if (initial && board && board.children.length > 0 && !(search?.value || "").trim() && (!bankFilter || bankFilter.value === "all") && (!networkFilter || networkFilter.value === "all") && quick === "all") {
      installLogoFallbacks(board);
      const updatedSuffix = meta.updated ? ` · Updated ${formatUpdatedDate(meta.updated)}` : "";
      if (count) count.textContent = `${cards.length} cards${updatedSuffix}`;
      return;
    }
    const list = filteredCards();
    const groups = groupCards(list);
    const [left,right] = splitGroups(groups);
    if (board) {
      board.classList.toggle("is-refreshed", animate);
      board.innerHTML = [left, right].filter(column => column.length).map(column => `<div class="cs-column">${column.map(bankGroup).join("")}</div>`).join("");
      board.hidden = list.length === 0;
      installLogoFallbacks(board);
    }
    if (empty) empty.hidden = list.length > 0;
    const updatedSuffix = meta.updated ? ` · Updated ${formatUpdatedDate(meta.updated)}` : "";
    if (count) count.textContent = `${list.length} card${list.length===1?"":"s"}${updatedSuffix}`;
    const clearFilters = $("#clearFilters");
    if (clearFilters) {
      clearFilters.disabled = !((search?.value || "").trim() || bankFilter?.value !== "all" || networkFilter?.value !== "all" || quick !== "all");
    }
  }

  function reset() {
    if (search) search.value = "";
    if (bankFilter) bankFilter.value = "all";
    if (networkFilter) networkFilter.value = "all";
    quick = "all";
    quickButtons.forEach(b => {
      const active = b.dataset.quick === "all";
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    render();
  }

  // Typing re-renders on every key, so it skips the fade the other filters get.
  search?.addEventListener("input", () => render({ animate: false }));
  bankFilter?.addEventListener("change", () => render());
  networkFilter?.addEventListener("change", () => render());
  $("#clearFilters")?.addEventListener("click", reset);
  $("#emptyReset")?.addEventListener("click", reset);
  quickButtons.forEach(button => button.addEventListener("click", () => {
    quick = button.dataset.quick;
    quickButtons.forEach(b => {
      const active = b === button;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    render();
  }));

  render({ initial: true });
  if (initialQuery) {
    requestAnimationFrame(() => document.querySelector("#collection")?.scrollIntoView({ block: "start" }));
  }
})();
