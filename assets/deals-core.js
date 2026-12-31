/* /deals logic shared by the page, the build script and the tests: Indian times, brands and logos,
 * live / upcoming / ended status, the page and homepage markup, and data validation.
 * No DOM access in this file. Data: assets/deals-data.js (window.DAILY_DEALS). */
(function (root) {
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const IST = 330 * 60e3; // India is UTC+5:30 all year.
  const DAY = 864e5;
  // CRED Deal of the Day runs one day; slice Spark runs a week. A drop can set its own `ends`.
  const SOURCES = {
    cred: { name: "CRED", program: "Deal of the Day", cadence: "Daily", days: 1, kind: "off",
      app: "https://app.cred.club/spQx/uj5s193e", cta: "Buy today’s gift cards" },
    slice: { name: "slice", program: "Spark", cadence: "Weekly", days: 7, kind: "cashback",
      app: "https://slice.bank.in/t?c=voDr9ya&ic=ABHIS1430853", cta: "Activate this week’s Sparks" },
  };
  const CATS = {
    food: "Food", groceries: "Groceries", shopping: "Shopping", fashion: "Fashion", beauty: "Beauty", electronics: "Electronics",
    travel: "Travel", rides: "Rides", entertainment: "Entertainment", health: "Health", home: "Home", jewellery: "Jewellery",
    fuel: "Fuel", bills: "Bills", learning: "Learning",
  };
  // Brands with an official app icon in assets/brands/<slug>.webp, their category, and other names people write.
  const BRANDS = {
    abhibus: ["AbhiBus", "travel"], adidas: ["adidas", "fashion"], agoda: ["Agoda", "travel"], "air-india": ["Air India", "travel"],
    airbnb: ["Airbnb", "travel"], airtel: ["Airtel", "bills"], ajio: ["AJIO", "fashion"], "allen-solly": ["Allen Solly", "fashion"],
    "amazon-pay": ["Amazon Pay", "shopping", "amazon pay gift card"], amazon: ["Amazon", "shopping", "amazon shopping voucher|amazon shopping|amazon voucher"],
    "apollo-247": ["Apollo 24|7", "health", "apollo|apollo pharmacy|apollo 247"], apple: ["Apple", "electronics", "apple gift card|app store"],
    audible: ["Audible", "entertainment"], "barbeque-nation": ["Barbeque Nation", "food", "bbq nation"], bata: ["Bata", "fashion"],
    behrouz: ["Behrouz Biryani", "food", "behrouz"], bewakoof: ["Bewakoof", "fashion"], bigbasket: ["bigbasket", "groceries", "big basket|bb now"],
    blinkit: ["Blinkit", "groceries"], "blue-tokai": ["Blue Tokai", "food"], bluestone: ["BlueStone", "jewellery"], boat: ["boAt", "electronics"],
    booking: ["Booking.com", "travel", "booking com"], bookmyshow: ["BookMyShow", "entertainment", "bms|book my show"], box8: ["BOX8", "food"],
    bpcl: ["BPCL", "fuel", "bharat petroleum|hello bpcl"], "burger-king": ["Burger King", "food"], "cafe-coffee-day": ["Café Coffee Day", "food", "ccd|cafe coffee day"],
    caratlane: ["CaratLane", "jewellery"], chaayos: ["Chaayos", "food"], chumbak: ["Chumbak", "home"], cinepolis: ["Cinépolis", "entertainment", "cinepolis"],
    cleartrip: ["Cleartrip", "travel"], "country-delight": ["Country Delight", "groceries"], cred: ["CRED", "shopping"], decathlon: ["Decathlon", "fashion"],
    district: ["District", "entertainment", "district by zomato|district movies|district dining"], dominos: ["Domino's", "food", "dominos|domino's pizza"], easemytrip: ["EaseMyTrip", "travel", "ease my trip"],
    eatsure: ["EatSure", "food"], eazydiner: ["EazyDiner", "food"], fabindia: ["Fabindia", "fashion"], fastrack: ["Fastrack", "fashion"],
    firstcry: ["FirstCry", "shopping"], flipkart: ["Flipkart", "shopping"], goibibo: ["Goibibo", "travel", "goibibo hotel|goibibo hotels|goibibo flight"], hamleys: ["Hamleys", "shopping"],
    hm: ["H&M", "fashion", "h and m|h&m"], "home-centre": ["Home Centre", "home"], hpcl: ["HPCL", "fuel", "hp pay|hindustan petroleum"],
    ikea: ["IKEA", "home"], "indian-oil": ["IndianOil", "fuel", "indian oil|iocl"], indigo: ["IndiGo", "travel"], irctc: ["IRCTC", "travel"],
    ixigo: ["ixigo", "travel"], jio: ["Jio", "bills", "myjio|jio recharge"], jiohotstar: ["JioHotstar", "entertainment", "hotstar|jio hotstar"],
    jiomart: ["JioMart", "groceries"], jockey: ["Jockey", "fashion"], kfc: ["KFC", "food"], kindle: ["Kindle", "learning"], lenskart: ["Lenskart", "fashion"],
    levis: ["Levi's", "fashion", "levis"], licious: ["Licious", "groceries"], lifestyle: ["Lifestyle", "fashion"], makemytrip: ["MakeMyTrip", "travel", "mmt|make my trip|makemytrip hotel|makemytrip hotels"],
    mamaearth: ["Mamaearth", "beauty"], "max-fashion": ["Max Fashion", "fashion", "max"], mcdonalds: ["McDonald's", "food", "mcdonalds|mcd"],
    meesho: ["Meesho", "shopping"], myntra: ["Myntra", "fashion"], netflix: ["Netflix", "entertainment"], netmeds: ["Netmeds", "health"],
    noise: ["Noise", "electronics"], "nykaa-fashion": ["Nykaa Fashion", "fashion"], "nykaa-man": ["Nykaa Man", "beauty"], nykaa: ["Nykaa", "beauty", "nykaa beauty|nykaa jewellery"],
    "ola-electric": ["Ola Electric", "electronics"], ola: ["Ola", "rides", "ola cabs"], oyo: ["OYO", "travel"], pantaloons: ["Pantaloons", "fashion"],
    pepperfry: ["Pepperfry", "home"], "peter-england": ["Peter England", "fashion"], pharmeasy: ["PharmEasy", "health"], "pizza-hut": ["Pizza Hut", "food"],
    plum: ["Plum", "beauty"], "prime-video": ["Prime Video", "entertainment", "amazon prime video|amazon prime"], puma: ["PUMA", "fashion"],
    purplle: ["Purplle", "beauty"], "pvr-inox": ["PVR INOX", "entertainment", "pvr|inox"], rapido: ["Rapido", "rides"], raymond: ["Raymond", "fashion"],
    redbus: ["redBus", "travel"], "reliance-digital": ["Reliance Digital", "electronics"], "shoppers-stop": ["Shoppers Stop", "fashion"], shopsy: ["Shopsy", "shopping"],
    slice: ["slice", "shopping"], snitch: ["Snitch", "fashion"], sonyliv: ["Sony LIV", "entertainment", "sonyliv|sony liv"], "souled-store": ["The Souled Store", "fashion", "souled store"],
    spotify: ["Spotify", "entertainment"], starbucks: ["Starbucks", "food"], sugar: ["SUGAR Cosmetics", "beauty", "sugar"], swiggy: ["Swiggy", "food", "swiggy dineout|dineout"],
    instamart: ["Instamart", "groceries", "swiggy instamart"], cultfit: ["cult.fit", "health", "cult fit|cult|curefit"], croma: ["Croma", "electronics"],
    subway: ["Subway", "food"], indriya: ["Indriya", "jewellery", "indriya gold jewellery|indriya jewellery"], "smart-bazaar": ["Smart Bazaar", "groceries", "reliance smart bazaar|reliance smart|smart bazar"],
    "house-of-rare": ["House of Rare", "fashion", "the house of rare|rare rabbit"],
    giva: ["GIVA", "jewellery", "giva gold|giva premium silver jewellery|giva silver|giva silver jewellery"], joyalukkas: ["Joyalukkas", "jewellery"],
    malabar: ["Malabar Gold & Diamonds", "jewellery", "malabar gold jewellery|malabar gold|malabar"], kalyan: ["Kalyan Jewellers", "jewellery", "kalyan gold|kalyan"],
    tira: ["Tira", "beauty", "tira beauty"], birkenstock: ["Birkenstock", "fashion"], manyavar: ["Manyavar", "fashion", "manyavar mohey"],
    skechers: ["Skechers", "fashion", "sketchers"], "google-play": ["Google Play", "entertainment", "googleplay|play store|google play store"],
    tanishq: ["Tanishq", "jewellery", "tanishq gold jewellery|tanishq gold"], "tata-1mg": ["Tata 1mg", "health", "1mg"], "tata-cliq": ["Tata CLiQ", "fashion", "tata cliq fashion|tata cliq luxury"],
    "tata-neu": ["Tata Neu", "shopping"], "tata-play": ["Tata Play", "bills"], "the-man-company": ["The Man Company", "beauty"], "third-wave": ["Third Wave Coffee", "food", "third wave"],
    titan: ["Titan", "jewellery"], uber: ["Uber", "rides"], udemy: ["Udemy", "learning"], uniqlo: ["UNIQLO", "fashion"], "urban-company": ["Urban Company", "home", "uc|urbanclap"],
    "urban-ladder": ["Urban Ladder", "home"], "van-heusen": ["Van Heusen", "fashion"], vi: ["Vi", "bills", "vodafone idea|vodafone"], "vijay-sales": ["Vijay Sales", "electronics"],
    westside: ["Westside", "fashion"], yatra: ["Yatra", "travel", "yatra flight|yatra flights|yatra hotel|yatra hotels"], youtube: ["YouTube", "entertainment", "youtube premium"], zara: ["ZARA", "fashion"],
    zee5: ["ZEE5", "entertainment", "zee 5"], zepto: ["Zepto", "groceries"], zomato: ["Zomato", "food"],
  };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  const num = (n) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(2)));
  const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z"));
  const isTime = (s) => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  const slug = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").replace(/['’.]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const key = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/['’.]/g, "").replace(/\s+/g, " ").trim();

  // Brand name (as written in the data) → brand slug.
  const ALIAS = new Map();
  for (const [s, [name, , aka]] of Object.entries(BRANDS)) {
    ALIAS.set(key(name), s);
    ALIAS.set(key(s.replace(/-/g, " ")), s);
    if (aka) for (const a of aka.split("|")) ALIAS.set(key(a), s);
  }
  /** { slug, cat, logo } for a deal: its own `logo`/`cat` win, then the brand list. */
  function brandOf(deal) {
    const s = deal.logo || ALIAS.get(key(deal.brand)) || slug(deal.brand);
    const b = BRANDS[s];
    return { slug: s, cat: deal.cat || (b && b[1]) || null, logo: b ? `/assets/brands/${s}.webp` : null };
  }

  /** "2026-12-07" + "18:30" (India) → epoch ms. */
  function istMs(date, time = "00:00") {
    const [y, m, d] = date.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    return Date.UTC(y, m - 1, d, hh, mm) - IST;
  }
  /** A time field: "HH:MM" on the drop's date, or "YYYY-MM-DD HH:MM". Returns { date, time } or null. */
  function parseWhen(v, date) {
    if (typeof v !== "string") return null;
    const t = v.trim();
    if (isTime(t)) return { date, time: t };
    const m = t.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})$/);
    return m && isDate(m[1]) && isTime(m[2]) ? { date: m[1], time: m[2] } : null;
  }
  function istParts(ms) {
    const d = new Date(ms + IST);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes() };
  }
  const isoOf = (ms) => { const p = istParts(ms); return `${p.y}-${String(p.m + 1).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`; };
  const todayIST = (now = Date.now()) => isoOf(now);
  const addDays = (iso, n) => new Date(Date.parse(iso + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
  const fmtDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
  const fmtDay = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]}`; };
  /** "8–14 Dec", "29 Dec – 4 Jan". */
  function fmtRange(a, b) {
    if (a === b) return fmtDay(a);
    const [, ma, da] = a.split("-").map(Number);
    const [, mb, db] = b.split("-").map(Number);
    return ma === mb ? `${da}–${db} ${MONTHS[mb - 1]}` : `${fmtDay(a)} – ${fmtDay(b)}`;
  }
  /** "9 PM", "9:30 AM", "midnight" (23:59). */
  function fmtTime(ms) {
    const p = istParts(ms);
    if (p.h === 23 && p.min === 59) return "midnight";
    const h = p.h % 12 || 12;
    return `${h}${p.min ? ":" + String(p.min).padStart(2, "0") : ""} ${p.h < 12 ? "AM" : "PM"}`;
  }
  /** Countdown parts: { d, h, m, s }; h, m and s are zero-padded. */
  function clock(ms) {
    const t = Math.max(0, Math.floor(ms / 1000));
    const pad = (n) => String(n).padStart(2, "0");
    return { d: Math.floor(t / 86400), h: pad(Math.floor((t % 86400) / 3600)), m: pad(Math.floor((t % 3600) / 60)), s: pad(t % 60) };
  }
  /** "5h 12m" style text, for the homepage and screen readers. */
  function fmtLeft(ms) {
    const c = clock(ms);
    if (c.d) return `${c.d}d ${+c.h}h`;
    if (+c.h) return `${+c.h}h ${+c.m}m`;
    return `${Math.max(1, +c.m)}m`;
  }

  /** Start and end (epoch ms). Default: `date` 00:00 to 23:59:59 on the last day (1 day CRED, 7 days slice). */
  function dropWindow(drop) {
    const s = parseWhen(drop.starts, drop.date) || { date: drop.date, time: "00:00" };
    const e = parseWhen(drop.ends, drop.date) || { date: addDays(drop.date, ((SOURCES[drop.source] || {}).days || 1) - 1), time: "23:59" };
    return { start: istMs(s.date, s.time), end: istMs(e.date, e.time) + (e.time === "23:59" ? 59e3 : 0) };
  }
  function dealEnd(deal, drop) {
    const e = parseWhen(deal.ends, drop.date);
    return e ? istMs(e.date, e.time) + (e.time === "23:59" ? 59e3 : 0) : dropWindow(drop).end;
  }
  function dropStatus(drop, now) {
    const { start, end } = dropWindow(drop);
    if (now < start) return "upcoming";
    if (now >= end) return "ended";
    return drop.deals.some((x) => !x.soldOut && dealEnd(x, drop) > now) ? "live" : "ended";
  }
  const dealLive = (deal, drop, now) => !deal.soldOut && dealEnd(deal, drop) > now;
  const dropId = (drop) => drop.id || `${drop.source}-${drop.date}`;

  const kindOf = (deal, drop) => deal.kind || SOURCES[drop.source].kind;
  /** "29% off", "₹100 cashback", or the deal's own text. */
  function dealHeadline(deal, drop) {
    const word = kindOf(deal, drop) === "cashback" ? "cashback" : "off";
    if (deal.discount != null) return `${num(deal.discount)}% ${word}`;
    if (deal.flat != null) return `${inr(deal.flat)} ${word}`;
    return deal.text;
  }
  /** Big figure split for the deal row: { big: "29%", small: "off" }. */
  function figureParts(deal, drop) {
    const word = kindOf(deal, drop) === "cashback" ? "cashback" : "off";
    if (deal.discount != null) return { big: `${num(deal.discount)}%`, small: word };
    if (deal.flat != null) return { big: inr(deal.flat), small: word };
    return { big: deal.text, small: "" };
  }
  function dealDetail(deal) {
    return [
      deal.value != null && `on a ${inr(deal.value)} gift card`,
      deal.cap != null && `up to ${inr(deal.cap)}`,
      deal.min != null && `on ${inr(deal.min)} or more`,
      deal.note,
    ].filter(Boolean).join(" · ");
  }
  // Abhishek's rule (2026-12-08): on CRED these gift cards always lead the list, in this order,
  // and get "Best deal" from these discounts up (Amazon Shopping Voucher 3%, Amazon Pay 2%, Flipkart 5%).
  const PINNED = ["amazon", "amazon-pay", "flipkart"];
  const BEST_AT = { amazon: 3, "amazon-pay": 2, flipkart: 5 };
  const pinOf = (deal, drop) => (drop.source === "cred" ? PINNED.indexOf(brandOf(deal).slug) : -1);
  // `best: true` on a deal shows the tag anyway (Abhishek called Flipkart 4% a best deal, 2026-12-21).
  const isBestDeal = (deal, drop) => {
    if (deal.best === true) return true;
    const s = drop.source === "cred" && brandOf(deal).slug;
    return !!s && s in BEST_AT && deal.discount != null && deal.discount >= BEST_AT[s];
  };
  // Sort key: pinned gift cards first, then the biggest discount, then flat amounts; sold out and ended last.
  const rank = (deal, drop, now) => (dealLive(deal, drop, now) ? 0 : 1e6)
    + (pinOf(deal, drop) >= 0 ? pinOf(deal, drop) - 1e5 : -(deal.discount != null ? deal.discount * 100 : deal.flat != null ? deal.flat / 10 : 0));

  // ---------- Markup ----------
  function logoHTML(deal, size = 48, cls = "dl-logo") {
    if (Array.isArray(deal.logos) && deal.logos.length > 1) {
      return `<span class="${cls} dl-swap" aria-hidden="true">${deal.logos.map((l) => `<img src="/assets/brands/${l}.webp" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`).join("")}</span>`;
    }
    const b = brandOf(deal);
    if (b.logo) return `<img class="${cls}" src="${b.logo}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`;
    return `<span class="${cls} ${cls}--text" aria-hidden="true">${esc(deal.brand.trim().charAt(0).toUpperCase())}</span>`;
  }
  const appIcon = (source, size = 44) => `<img class="dl-app-icon" src="/assets/brands/${source}.webp" alt="" width="${size}" height="${size}">`;

  /** Live countdown: HH:MM:SS, with days for weekly drops, and a bar for how much of the drop is
   *  left (live drops only, `from` = drop start). The browser updates it every second. */
  function timerHTML(target, now, label, at, from) {
    const c = clock(target - now);
    // One <i> per digit, so the browser rolls only the digits that change.
    const unit = (v, u) => `<span class="dl-t"><b data-u="${u}">${[...String(v)].map((n) => `<i>${n}</i>`).join("")}</b><small>${{ d: c.d === 1 ? "day" : "days", h: "hrs", m: "min", s: "sec" }[u]}</small></span>`;
    const sep = `<span class="dl-t-sep" aria-hidden="true">:</span>`;
    const left = from != null && target > from ? Math.min(1, Math.max(0, (target - now) / (target - from))) : null;
    return `<div class="dl-timer${target - now < 3600e3 ? " is-soon" : ""}" data-dl-timer="${target}"${from != null ? ` data-dl-from="${from}"` : ""}>
          <span class="dl-timer-meta"><span class="dl-timer-label">${label}</span><span class="dl-timer-at">${esc(at)}</span></span>
          <span class="dl-timer-clock" role="timer" aria-label="${esc(label)} ${fmtLeft(target - now)}">${c.d ? `${unit(c.d, "d")}<span class="dl-t-gap" aria-hidden="true"></span>` : ""}${unit(c.h, "h")}${sep}${unit(c.m, "m")}${sep}${unit(c.s, "s")}</span>
          ${left != null ? `<span class="dl-timer-bar" aria-hidden="true"><i style="--left:${left.toFixed(4)}"></i></span>` : ""}
        </div>`;
  }

  function dealHTML(deal, drop, now) {
    const live = dealLive(deal, drop, now);
    const end = dealEnd(deal, drop);
    const b = brandOf(deal);
    const f = figureParts(deal, drop);
    const own = deal.ends && end !== dropWindow(drop).end;
    // Where an offer works says more than its category, so it takes that line when there is one.
    const meta = [deal.use || (b.cat && CATS[b.cat]), deal.value != null && `${inr(deal.value)} gift card`, deal.note].filter(Boolean);
    const terms = [
      deal.cap != null && `Up to ${inr(deal.cap)}`,
      deal.min != null && `Min. ${inr(deal.min)}`,
      deal.limit,
      deal.validity && `Card valid ${deal.validity}`,
    ].filter(Boolean);
    const flag = deal.soldOut ? '<span class="dl-flag">Sold out</span>'
      : !live ? '<span class="dl-flag">Ended</span>'
      : own ? `<span class="dl-flag dl-flag--soon">Till ${fmtTime(end)}</span>`
      : isBestDeal(deal, drop) ? '<span class="dl-flag dl-flag--best">Best deal</span>' : "";
    return `<li class="dl-row${live ? "" : " is-over"}" data-cat="${b.cat || "other"}" data-end="${end}">
            ${logoHTML(deal)}
            <span class="dl-row-copy">
              <span class="dl-brand">${esc(deal.brand)}</span>
              ${meta.length ? `<span class="dl-meta">${meta.map(esc).join(" · ")}</span>` : ""}
              ${terms.length || flag ? `<span class="dl-terms">${flag}${terms.map((t) => `<span>${esc(t)}</span>`).join("")}</span>` : ""}
            </span>
            <span class="dl-fig"><b>${esc(f.big)}</b>${f.small ? `<small>${f.small}</small>` : ""}</span>
          </li>`;
  }

  /** One drop inside its app column: timer, then deals (pinned gift cards, then biggest discount). */
  function dropHTML(drop, now) {
    const src = SOURCES[drop.source];
    const status = dropStatus(drop, now);
    const { start, end } = dropWindow(drop);
    const lastDay = isoOf(end - 1000);
    const deals = drop.deals.map((d, i) => ({ d, i })).sort((a, b) => rank(a.d, drop, now) - rank(b.d, drop, now) || a.i - b.i).map(({ d }) => d);
    // A limit every deal shares ("Valid once") reads once under the timer, not on every row.
    const shared = deals.length > 1 && deals.every((d) => d.limit && d.limit === deals[0].limit) ? deals[0].limit : null;
    const rows = shared ? deals.map((d) => ({ ...d, limit: undefined })) : deals;
    const note = [drop.note && (/[.!?]$/.test(drop.note) ? drop.note : `${drop.note}.`), shared && `Each offer: ${shared.charAt(0).toLowerCase()}${shared.slice(1)}.`].filter(Boolean).join(" ");
    const timer = status === "upcoming"
      ? timerHTML(start, now, `Next ${src.program} starts in`, `${fmtDay(isoOf(start))}, ${fmtTime(start)}`)
      : timerHTML(end, now, "Ends in", `${fmtTime(end) === "midnight" ? "Midnight" : fmtTime(end)}, ${fmtDay(lastDay)}`, start);
    const range = fmtRange(drop.date, lastDay);
    return `<section class="dl-drop" data-status="${status}" id="${esc(dropId(drop))}" aria-label="${esc(drop.title || `${src.name} ${src.program}`)}, ${range}">
        ${timer}
        ${drop.title || note ? `<p class="dl-drop-note">${drop.title ? `<b>${esc(drop.title)}</b>` : ""}${note ? ` ${esc(note)}` : ""}</p>` : ""}
        <ol class="dl-rows">
          ${rows.map((d) => dealHTML(d, drop, now)).join("\n          ")}
        </ol>
        <p class="dl-none" hidden>None in this category.</p>
      </section>`;
  }

  const sortLive = (a, b) => dropWindow(a).start - dropWindow(b).start || dropWindow(a).end - dropWindow(b).end;
  const sortPast = (a, b) => b.date.localeCompare(a.date) || dropWindow(b).end - dropWindow(a).end || a.source.localeCompare(b.source);
  const liveDrops = (data, now) => data.drops.filter((d) => dropStatus(d, now) !== "ended").sort(sortLive);
  const pastDrops = (data, now) => data.drops.filter((d) => dropStatus(d, now) === "ended").sort(sortPast);

  /** "Open app" button at the foot of an app column. Referral links: rel=sponsored, like Apply buttons. */
  function openHTML(source) {
    const src = SOURCES[source];
    return `<div class="dl-open-wrap">
        <a class="dl-open dl-open--${source}" href="${esc(src.app)}" target="_blank" rel="sponsored noopener noreferrer">
          <span class="dl-open-icon"><img src="/assets/brands/${source}.webp" alt="" width="40" height="40" loading="lazy" decoding="async"></span>
          <span class="dl-open-copy"><b>Open ${src.name}</b><small>${esc(src.cta)}</small></span>
          <span class="dl-open-go" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg></span>
        </a>
      </div>`;
  }

  /** One app column: icon + name header, then its live and upcoming drops, or an empty note. */
  function appHTML(data, source, now) {
    const src = SOURCES[source];
    const drops = liveDrops(data, now).filter((d) => d.source === source);
    const live = drops.filter((d) => dropStatus(d, now) === "live");
    const last = pastDrops(data, now).find((d) => d.source === source);
    const sub = live.length ? `${src.cadence} · ${fmtRange(live[0].date, isoOf(dropWindow(live[0]).end - 1000))}` : src.cadence;
    const empty = `<div class="dl-empty">
        <p><b>No ${src.program} ${source === "slice" ? "this week" : "today"} yet.</b> ${source === "slice" ? "This week’s Sparks show" : "Today’s deals show"} up here as soon as they go live.${last ? ` Last one: <time datetime="${last.date}">${fmtDay(last.date)}</time>.` : ""}</p>
      </div>`;
    return `<article class="dl-app dl-app--${source}" data-source="${source}" aria-labelledby="dl-${source}-title">
      <header class="dl-app-head">
        ${appIcon(source)}
        <div class="dl-app-name">
          <h2 id="dl-${source}-title">${src.name} <span>${src.program}</span></h2>
          <p>${sub}</p>
        </div>
        ${live.length ? `<span class="dl-live">Live</span>` : ""}
      </header>
      ${live.length ? "" : empty}
      ${drops.map((d) => dropHTML(d, now)).join("\n      ")}
      ${openHTML(source)}
    </article>`;
  }
  const boardHTML = (data, now) => ["cred", "slice"].map((s) => appHTML(data, s, now)).join("\n    ");

  /** Phone-width switch between the two app columns, with each app's live deal count. */
  function switchHTML(data, now, show = "cred") {
    return ["cred", "slice"].map((s) => {
      const n = liveDrops(data, now).filter((d) => d.source === s && dropStatus(d, now) === "live")
        .reduce((k, d) => k + d.deals.filter((x) => dealLive(x, d, now)).length, 0);
      return `<button type="button" class="dl-sw" data-app="${s}" aria-pressed="${s === show}"><img src="/assets/brands/${s}.webp" alt="" width="22" height="22"><b class="dl-sw-name">${SOURCES[s].name}<span class="dl-sw-long">${SOURCES[s].program}</span><span class="dl-sw-short">${SOURCES[s].cadence}</span></b>${n ? `<i>${n}</i>` : ""}</button>`;
    }).join("");
  }

  /** Category chips for what is live now ("All" first). Empty when there's too little to filter. */
  function catsHTML(data, now) {
    const counts = new Map();
    for (const drop of liveDrops(data, now)) {
      if (dropStatus(drop, now) !== "live") continue;
      for (const deal of drop.deals) {
        if (!dealLive(deal, drop, now)) continue;
        const c = brandOf(deal).cat || "other";
        counts.set(c, (counts.get(c) || 0) + 1);
      }
    }
    const total = [...counts.values()].reduce((a, b) => a + b, 0);
    if (total < 4 || counts.size < 2) return "";
    const list = [...counts].sort((a, b) => b[1] - a[1]);
    return `<button type="button" class="dl-cat" data-cat="all" aria-pressed="true">All <span>${total}</span></button>` +
      list.map(([c, n]) => `<button type="button" class="dl-cat" data-cat="${c}" aria-pressed="false">${c === "other" ? "Other" : CATS[c]} <span>${n}</span></button>`).join("");
  }

  /** Ended drops, newest first, grouped by month. The newest month is open. Each month shows its
   *  first PAST_SHOWN drops; the rest are in the page too, behind a "Show all" button (deals.js). */
  const PAST_SHOWN = 5;
  function archiveHTML(data, now) {
    const list = pastDrops(data, now);
    if (!list.length) return `<p class="dl-past-empty">Nothing here yet. Deals land here once they end.</p>`;
    const months = new Map();
    for (const d of list) {
      const k = d.date.slice(0, 7);
      if (!months.has(k)) months.set(k, []);
      months.get(k).push(d);
    }
    return [...months].map(([k, drops], i) => {
      const [y, m] = k.split("-").map(Number);
      const count = drops.reduce((n, d) => n + d.deals.length, 0);
      return `<details class="dl-month" data-month="${k}"${i === 0 ? " open" : ""}>
      <summary><span>${MONTHS_LONG[m - 1]} ${y}</span><span class="dl-month-count">${count} ${count === 1 ? "deal" : "deals"}</span><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></summary>
      <ol class="dl-past">
        ${drops.map((d, j) => `<li class="dl-past-row${j >= PAST_SHOWN ? " is-more" : ""}" data-source="${d.source}">
          <span class="dl-past-when"><img src="/assets/brands/${d.source}.webp" alt="" width="22" height="22" loading="lazy"><span><b>${esc(SOURCES[d.source].name)}</b> <time datetime="${d.date}">${fmtRange(d.date, isoOf(dropWindow(d).end - 1000))}</time></span></span>
          <ul class="dl-past-deals">${[...d.deals].sort((p, q) => rank(p, d, Infinity) - rank(q, d, Infinity)).map((x) => `<li${isBestDeal(x, d) ? ` class="is-best"` : ""}>${logoHTML(x, 32, "dl-plogo")}<span><b>${esc(x.brand)}</b> <span class="dl-past-fig"><em>${esc(dealHeadline(x, d))}</em>${x.value != null ? ` <small>on ${inr(x.value)}</small>` : x.cap != null ? ` <small>up to ${inr(x.cap)}</small>` : ""}</span></span></li>`).join("")}</ul>
        </li>`).join("\n        ")}
      </ol>
      ${drops.length > PAST_SHOWN ? `<button type="button" class="dl-more">Show all ${count} deals from ${MONTHS_LONG[m - 1]}</button>` : ""}
    </details>`;
    }).join("\n    ");
  }

  /** Homepage bento tile visual: up to 4 live deals as coupons, biggest discount first. */
  function homeHTML(data, now) {
    const picks = [];
    for (const drop of liveDrops(data, now).filter((d) => dropStatus(d, now) === "live")) {
      for (const deal of drop.deals) if (dealLive(deal, drop, now)) picks.push({ deal, drop });
    }
    picks.sort((a, b) => rank(a.deal, a.drop, now) - rank(b.deal, b.drop, now));
    return picks.slice(0, 4).map(({ deal, drop }) => `<li class="bt-coupon" data-end="${dealEnd(deal, drop)}">${logoHTML(deal, 32)}<span class="bt-coupon-name"><b>${esc(deal.brand)}</b><span>${SOURCES[drop.source].name} ${SOURCES[drop.source].program}</span></span><span class="bt-coupon-fig">${esc(dealHeadline(deal, drop))}</span></li>`).join("");
  }

  /** Site-wide deals bar (assets/deals-bar.json): one entry per live or upcoming drop with its window,
   *  deal count and best figure ("29% off", "₹250 cashback"). The browser shows the ones live right now. */
  function barJSON(data, now) {
    const drops = liveDrops(data, now).map((drop) => {
      const { start, end } = dropWindow(drop);
      const deals = drop.deals.filter((d) => !d.soldOut);
      const word = (d) => (kindOf(d, drop) === "cashback" ? "cashback" : "off");
      const pct = deals.filter((d) => d.discount != null).sort((a, b) => b.discount - a.discount)[0];
      const flat = deals.filter((d) => d.flat != null).sort((a, b) => b.flat - a.flat)[0];
      const best = pct ? `${num(pct.discount)}% ${word(pct)}` : flat ? `${inr(flat.flat)} ${word(flat)}` : null;
      return { source: drop.source, start, end, count: deals.length, best };
    });
    return { updated: data.updated, drops };
  }

  /** Live deal count per app, for the page and tests. */
  function counts(data, now) {
    const n = { all: 0, cred: 0, slice: 0 };
    for (const drop of liveDrops(data, now)) {
      if (dropStatus(drop, now) !== "live") continue;
      const k = drop.deals.filter((d) => dealLive(d, drop, now)).length;
      n[drop.source] += k;
      n.all += k;
    }
    return n;
  }

  // ---------- Validation ----------
  function validate(data) {
    const errors = [];
    const warnings = [];
    if (!data || !Array.isArray(data.drops)) return { errors: ["window.DAILY_DEALS.drops must be an array"], warnings };
    if (!isDate(data.updated)) errors.push("updated must be a YYYY-MM-DD date");
    const ids = new Set();
    data.drops.forEach((drop, i) => {
      const at = `drops[${i}]${drop && drop.source && drop.date ? ` (${drop.source} ${drop.date})` : ""}`;
      if (!drop || typeof drop !== "object") return errors.push(`${at}: not an object`);
      if (!SOURCES[drop.source]) errors.push(`${at}: source must be "cred" or "slice"`);
      if (!isDate(drop.date)) errors.push(`${at}: date must be YYYY-MM-DD`);
      for (const k of ["starts", "ends"]) if (drop[k] != null && !parseWhen(drop[k], drop.date)) errors.push(`${at}: ${k} must be "HH:MM" or "YYYY-MM-DD HH:MM" (India time)`);
      if (!Array.isArray(drop.deals) || !drop.deals.length) errors.push(`${at}: needs at least one deal`);
      if (!SOURCES[drop.source] || !isDate(drop.date) || !Array.isArray(drop.deals)) return;
      const id = dropId(drop);
      if (ids.has(id)) errors.push(`${at}: two drops share the id "${id}" (add an id to one)`);
      ids.add(id);
      const w = dropWindow(drop);
      if (w.end <= w.start) errors.push(`${at}: ends before it starts`);
      for (const k of ["title", "note"]) if (drop[k] != null && typeof drop[k] !== "string") errors.push(`${at}: ${k} must be text`);
      drop.deals.forEach((deal, j) => {
        const dat = `${at} deal ${j + 1}${deal && deal.brand ? ` (${deal.brand})` : ""}`;
        if (!deal || typeof deal.brand !== "string" || !deal.brand.trim()) return errors.push(`${dat}: brand is required`);
        const figures = ["discount", "flat", "text"].filter((k) => deal[k] != null);
        if (figures.length !== 1) errors.push(`${dat}: give exactly one of discount (%), flat (₹) or text`);
        if (deal.discount != null && !(typeof deal.discount === "number" && deal.discount > 0 && deal.discount <= 100)) errors.push(`${dat}: discount must be a number from 0 to 100`);
        for (const k of ["flat", "value", "cap", "min"]) if (deal[k] != null && !(typeof deal[k] === "number" && deal[k] > 0)) errors.push(`${dat}: ${k} must be a positive number of rupees`);
        for (const k of ["note", "limit", "validity", "use"]) if (deal[k] != null && typeof deal[k] !== "string") errors.push(`${dat}: ${k} must be text`);
        if (deal.kind != null && deal.kind !== "off" && deal.kind !== "cashback") errors.push(`${dat}: kind must be "off" or "cashback"`);
        if (deal.cat != null && !CATS[deal.cat]) errors.push(`${dat}: cat must be one of ${Object.keys(CATS).join(", ")}`);
        if (deal.ends != null && !parseWhen(deal.ends, drop.date)) errors.push(`${dat}: ends must be "HH:MM" or "YYYY-MM-DD HH:MM"`);
        if (deal.logo != null && !BRANDS[deal.logo]) errors.push(`${dat}: no logo "${deal.logo}" in assets/brands/`);
        if (deal.logos != null) for (const l of [].concat(deal.logos)) if (!BRANDS[l]) errors.push(`${dat}: no logo "${l}" in assets/brands/`);
        const b = brandOf(deal);
        if (!b.logo) warnings.push(`${dat}: no logo for "${deal.brand}" in assets/brands/ (add one; a letter tile shows until then)`);
        if (!b.cat) warnings.push(`${dat}: no category for "${deal.brand}" (add cat:)`);
      });
    });
    return { errors, warnings };
  }

  const api = {
    SOURCES, CATS, BRANDS, esc, inr, istMs, istParts, isoOf, todayIST, addDays, fmtDate, fmtDay, fmtRange, fmtTime, fmtLeft, clock, parseWhen,
    brandOf, dropWindow, dealEnd, dropStatus, dealLive, dropId, dealHeadline, figureParts, dealDetail, counts,
    liveDrops, pastDrops, boardHTML, switchHTML, appHTML, catsHTML, archiveHTML, dropHTML, homeHTML, timerHTML, barJSON, validate,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DealsCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
