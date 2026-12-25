/* Credit card UPI ID generator (avhishek.in/credit-card-upi-id).
   Builds the UPI ID a bank publishes for card bill payments from window.PAY_METHODS,
   the same data as the pay page, so the two can't disagree. Only UPI methods with a
   `pattern` qualify. Everything runs in the browser: nothing typed here is stored,
   sent or put in the URL.
   The bank picker and the "other banks" list are baked into the HTML by
   `pnpm build:upi` (scripts/upi/bake.mjs) from pickerHTML()/othersHTML() below. */
(() => {
  const DATA = window.PAY_METHODS || {};
  const isNode = typeof document === "undefined";

  const order = ["ICICI Bank", "Axis Bank", "Equitas Small Finance Bank", "AU Small Finance Bank", "SBI Card", "IDFC FIRST Bank", "American Express"];
  const marks = {
    "Axis Bank":"utib.svg", "Kotak Mahindra Bank":"kkbk.svg", "SBI Card":"sbin.svg", "IDFC FIRST Bank":"idfb.svg", "ICICI Bank":"icic.svg",
    "BOBCARD":"barb.svg", "YES BANK":"yesb.svg", "HDFC Bank":"hdfc.svg", "Punjab National Bank":"punb.svg", "Indian Bank":"idib.svg",
    "Bank of India":"bkid.svg", "Canara Bank":"cnrb.svg", "RBL Bank":"ratn.svg", "IndusInd Bank":"indb.svg", "AU Small Finance Bank":"aubl.svg",
    "HSBC India":"hsbc.svg", "American Express":"americanexpress.svg", "CSB Bank":"csbk.svg", "Federal Bank":"fdrl.svg",
    "Standard Chartered Bank":"scbl.svg", "Union Bank of India":"ubin.svg", "DBS Bank":"dbs.svg", "OneCard":"onecard.svg",
    "Equitas Small Finance Bank":"esfb.svg", "SBM Bank India":"sbm.png", "Unity Small Finance Bank":"unity-custom.png"
  };
  const shortNames = {
    "Axis Bank":"Axis Bank", "Kotak Mahindra Bank":"Kotak", "IDFC FIRST Bank":"IDFC FIRST", "ICICI Bank":"ICICI Bank",
    "HDFC Bank":"HDFC", "Punjab National Bank":"PNB", "Canara Bank":"Canara", "RBL Bank":"RBL", "IndusInd Bank":"IndusInd",
    "Equitas Small Finance Bank":"Equitas Bank", "AU Small Finance Bank":"AU Bank", "HSBC India":"HSBC", "American Express":"Amex",
    "SBM Bank India":"SBM", "Unity Small Finance Bank":"Unity", "CSB Bank":"CSB", "Federal Bank":"Federal",
    "Standard Chartered Bank":"Standard Chartered", "Union Bank of India":"Union Bank", "DBS Bank":"DBS"
  };

  const esc = (v = "") => String(v).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const slug = bank => bank.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const short = bank => shortNames[bank] || bank;
  const fmtDate = iso => {
    const d = new Date(iso + "T00:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };

  // A placeholder in a pattern becomes one input: the mobile number, the last N
  // card digits, or the full N-digit card number.
  const slotOf = ph => {
    if (/mobile/i.test(ph)) return { key: "mobile", len: 10, label: "Mobile number" };
    const last = ph.match(/last (\d+)/i);
    if (last) return { key: "card", len: +last[1], partial: true, label: `Last ${last[1]} digits` };
    const full = ph.match(/(\d+)-digit/);
    if (full) return { key: "card", len: +full[1], partial: false, label: `${full[1]}-digit card number` };
    return null;
  };

  const upiBanks = () => {
    const names = order.filter(b => DATA[b]);
    return names.flatMap(name => {
      const bank = DATA[name];
      const method = (bank.methods || []).find(m => m.kind === "upi" && m.fields && m.fields[0] && m.fields[0].pattern);
      if (!method) return [];
      const field = method.fields[0];
      const parts = field.pattern.map(p => typeof p === "string" ? { fixed: p } : { ph: p.ph, ...slotOf(p.ph) });
      if (parts.some(p => !p.fixed && !p.key)) return [];
      return [{ name, slug: slug(name), method, field, parts, keys: Object.fromEntries(field.keys || []), checked: bank.checked || window.PAY_CHECKED || "" }];
    });
  };
  const otherBanks = () => {
    const hasPublishedUpi = bank => (bank.methods || []).some(m => m.kind === "upi" && m.fields?.[0]?.pattern);
    return Object.keys(DATA).filter(b => !hasPublishedUpi(DATA[b])).sort((a, b) => short(a).localeCompare(short(b)));
  };

  const logo = bank => `<span class="ui-logo" aria-hidden="true"><img src="/assets/bank-logos/${esc(marks[bank] || "")}" alt="" width="28" height="28" decoding="async"></span>`;

  function pickerHTML() {
    return upiBanks().map((b, i) => `<label class="ui-pick">
        <input type="radio" name="bank" value="${esc(b.slug)}"${i === 0 ? " checked" : ""}>
        ${logo(b.name)}<span class="ui-pick-name">${esc(short(b.name))}</span>
      </label>`).join("");
  }
  function othersHTML() {
    return otherBanks().map(b => `<li><a href="/pay-credit-card-bill#bank-${esc(slug(b))}">${marks[b] ? `<img src="/assets/bank-logos/${esc(marks[b])}" alt="" aria-hidden="true" width="20" height="20" loading="lazy" decoding="async">` : ""}${esc(short(b))}</a></li>`).join("");
  }

  if (isNode) {
    module.exports = { pickerHTML, othersHTML, upiBanks };
    return;
  }

  /* ---------- Browser ---------- */
  const $ = id => document.getElementById(id);
  const form = $("uiForm");
  if (!form) return;
  const banks = upiBanks();
  const bySlug = Object.fromEntries(banks.map(b => [b.slug, b]));
  const els = {
    mobileField: $("mobileField"), mobile: $("mobile"), mobileHint: $("mobileHint"), mobileErr: $("mobile-err"),
    cardField: $("cardField"), card: $("card"), cardLabel: $("cardLabel"), cardHint: $("cardHint"), cardErr: $("card-err"),
    amount: $("amount"), amountErr: $("amount-err"),
    vpa: $("vpa"), vpaState: $("vpaState"), bankName: $("bankName"), bankLogo: $("bankLogo"),
    picker: document.querySelector(".ui-picker"), qr: $("qr"), copy: $("btnCopy"), pay: $("btnPay"), save: $("btnSave"), status: $("status"),
    facts: $("bankFacts"),
    dock: $("uiDock"), dockVpa: $("dockVpa"), dockLogo: $("dockLogo"), dockCopy: $("dockCopy"), dockJump: $("dockJump"),
    slip: document.querySelector(".ui-slip")
  };
  const digits = v => String(v || "").replace(/\D/g, "");
  const luhn = num => {
    let sum = 0;
    for (let i = 0; i < num.length; i++) {
      let d = +num[num.length - 1 - i];
      if (i % 2) { d *= 2; if (d > 9) d -= 9; }
      sum += d;
    }
    return sum % 10 === 0;
  };

  let bank = banks[0];
  let ready = "";

  function setBank(next, focus) {
    bank = next;
    const slots = bank.parts.filter(p => p.key);
    const mobile = slots.find(p => p.key === "mobile");
    const card = slots.find(p => p.key === "card");
    els.mobileField.hidden = !mobile;
    els.cardField.hidden = !card;
    if (card) {
      els.cardLabel.textContent = card.partial ? `Last ${card.len} digits of your card` : `Your ${card.len}-digit card number`;
      els.card.placeholder = card.partial ? "0".repeat(card.len).replace(/0/g, "•") : (card.len === 15 ? "3XXX XXXXXX XXXXX" : "XXXX XXXX XXXX XXXX");
      els.cardHint.textContent = bank.keys[card.ph] || "";
    }
    if (mobile) els.mobileHint.textContent = bank.keys[mobile.ph] || "The mobile number registered with your card.";
    els.card.value = "";
    els.cardErr.textContent = "";
    els.card.closest(".ce-input").classList.remove("is-invalid");
    els.bankName.textContent = bank.name;
    els.bankLogo.src = `/assets/bank-logos/${marks[bank.name] || ""}`;
    if (els.dockLogo) els.dockLogo.src = els.bankLogo.src;
    renderFacts();
    update();
    if (focus) (mobile ? els.mobile : els.card).focus({ preventScroll: true });
  }

  function values() {
    const out = { mobile: "", card: "", trimmed: false };
    let m = digits(els.mobile.value);
    if (m.length === 12 && m.startsWith("91")) m = m.slice(2);
    if (m.length === 11 && m.startsWith("0")) m = m.slice(1);
    out.mobile = m;
    const slot = bank.parts.find(p => p.key === "card");
    let c = digits(els.card.value);
    if (slot && slot.partial && c.length > slot.len) { c = c.slice(-slot.len); out.trimmed = true; }
    out.card = c;
    return out;
  }

  function check(v) {
    const errs = { mobile: "", card: "" };
    for (const p of bank.parts) {
      if (p.key === "mobile" && v.mobile && v.mobile.length === 10 && !/^[6-9]/.test(v.mobile)) errs.mobile = "Indian mobile numbers start with 6, 7, 8 or 9.";
      if (p.key === "mobile" && v.mobile.length > 10) errs.mobile = "That’s more than 10 digits. Leave out +91 or 0 at the start.";
      if (p.key === "card" && !p.partial && v.card.length === p.len) {
        if (p.len === 15 && !/^3[47]/.test(v.card)) errs.card = "Amex card numbers start with 34 or 37.";
        else if (!luhn(v.card)) errs.card = "This number doesn’t look like a valid card number. Check for a typo.";
      }
      if (p.key === "card" && !p.partial && v.card.length > p.len) errs.card = `That’s more than ${p.len} digits.`;
    }
    return errs;
  }

  function update() {
    const v = values();
    const errs = check(v);
    els.mobileErr.textContent = errs.mobile;
    els.mobile.closest(".ce-input").classList.toggle("is-invalid", !!errs.mobile);
    els.cardErr.textContent = errs.card;
    els.card.closest(".ce-input").classList.toggle("is-invalid", !!errs.card);
    const slot = bank.parts.find(p => p.key === "card");
    if (slot && slot.partial) {
      els.cardHint.textContent = v.trimmed
        ? `Only the last ${slot.len} digits are used. The rest of your card number isn’t needed.`
        : (bank.keys[slot.ph] || "");
    }

    let complete = !errs.mobile && !errs.card;
    els.vpa.innerHTML = bank.parts.map(p => {
      if (p.fixed) return `<span class="ui-seg is-fixed">${esc(p.fixed)}</span>`;
      const got = v[p.key].slice(0, p.len);
      if (got.length < p.len) complete = false;
      const rest = "•".repeat(Math.max(0, p.len - got.length));
      return `<span class="ui-seg is-slot${got.length === p.len ? " is-full" : ""}" data-label="${esc(p.label)}"><span class="ui-typed">${esc(got)}</span><span class="ui-rest">${rest}</span></span>`;
    }).join("");

    const amount = parseAmount();
    if (amount === null) complete = false;
    const id = complete ? bank.parts.map(p => p.fixed || v[p.key]).join("") : "";
    ready = id;
    els.vpa.classList.toggle("is-ready", !!id);
    els.vpa.setAttribute("aria-label", id ? `UPI ID ${id}` : "UPI ID, not complete yet");
    const need = bank.parts.filter(p => p.key && v[p.key].length < p.len).map(p => p.key === "mobile" ? "your mobile number" : p.partial ? `the last ${p.len} card digits` : "your card number");
    els.vpaState.textContent = id ? "Ready to pay" : (errs.mobile || errs.card) ? "Check the highlighted field" : `Add ${need.join(" and ")}`;
    els.vpaState.dataset.state = id ? "ready" : (errs.mobile || errs.card) ? "error" : "pending";
    [els.copy, els.save].forEach(b => { b.disabled = !id; });
    const mSlot = bank.parts.find(p => p.key === "mobile");
    els.mobileField.classList.toggle("is-done", !!mSlot && v.mobile.length === 10 && !errs.mobile);
    els.cardField.classList.toggle("is-done", !!slot && v.card.length === slot.len && !errs.card);
    els.amount.closest(".ce-field").classList.toggle("is-done", amount > 0);
    els.picker.closest(".ce-field").classList.add("is-done");
    if (els.dockVpa) els.dockVpa.textContent = id;
    syncDock();
    if (id) {
      els.pay.href = payLink(id, amount);
      els.pay.removeAttribute("aria-disabled");
    } else {
      els.pay.removeAttribute("href");
      els.pay.setAttribute("aria-disabled", "true");
    }
    drawQr(id ? payLink(id, amount) : "");
  }

  function parseAmount() {
    const raw = els.amount.value.replace(/[,₹\s]/g, "");
    els.amount.closest(".ce-input").classList.remove("is-invalid");
    els.amountErr.textContent = "";
    if (!raw) return 0;
    const n = Number(raw);
    if (!isFinite(n) || n <= 0 || !/^\d+(\.\d{1,2})?$/.test(raw)) {
      els.amountErr.textContent = "Enter an amount in rupees, like 2500 or 2500.50.";
      els.amount.closest(".ce-input").classList.add("is-invalid");
      return null;
    }
    return n;
  }

  function payLink(id, amount) {
    const q = [`pa=${encodeURIComponent(id)}`, `pn=${encodeURIComponent(bank.name + " Credit Card")}`];
    if (amount) q.push(`am=${amount.toFixed(2)}`);
    q.push("cu=INR", `tn=${encodeURIComponent("Credit card bill")}`);
    return "upi://pay?" + q.join("&");
  }

  let lastQr = null;
  function drawQr(text) {
    els.qr.classList.toggle("is-empty", !text);
    if (!text) lastQr = null;
    if (!text || typeof window.qrcode !== "function") {
      els.qr.innerHTML = `<span class="ui-qr-empty">Your QR code appears here once the UPI ID is complete.</span>`;
      return;
    }
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    lastQr = qr;
    const n = qr.getModuleCount();
    let d = "";
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    els.qr.innerHTML = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="UPI QR code for ${esc(ready)}" shape-rendering="crispEdges"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
  }

  // Same steps for every bank (Abhishek's wording), rather than each bank's own "how" line.
  const HOW = "Copy this UPI ID or scan the QR code in any UPI app, like PhonePe, Google Pay, Paytm, CRED or BHIM. Check the payee details, then pay.";

  // UPI card payments usually post almost instantly in practice; Amex is the exception and keeps
  // its own stated time. Where a bank states a longer time, that wording is still shown below.
  const STATED_TIME_ONLY = ["American Express"];
  function postingTime(m, speedCls) {
    if (STATED_TIME_ONLY.includes(bank.name)) {
      return m.time ? `<li class="ui-fact"><span class="ui-fact-k">Posting time</span><span class="ui-time${speedCls}">${esc(m.time)}</span></li>` : "";
    }
    const stated = m.time && !/not stated|instant/i.test(m.time) ? `<span class="ui-fact-sub">${esc(bank.name)} states: ${esc(m.time)}</span>` : "";
    return `<li class="ui-fact"><span class="ui-fact-k">Posting time</span><span><span class="ui-time is-fast">Almost instant</span>${stated}</span></li>`;
  }

  function renderFacts() {
    const m = bank.method;
    const src = m.src;
    const speedCls = m.speed ? ` is-${m.speed}` : "";
    const verify = "Before you pay, check that your UPI app shows " + bank.name + " (or its card division) as the payee. If it shows anyone else, don’t pay.";
    els.facts.innerHTML = [
      postingTime(m, speedCls),
      `<li class="ui-fact"><span class="ui-fact-k">How</span><span>${esc(HOW)}</span></li>`,
      m.note ? `<li class="ui-fact"><span class="ui-fact-k">Bank’s note</span><span>${esc(m.note)}</span></li>` : "",
      `<li class="ui-fact is-warn"><span class="ui-fact-k">Payee check</span><span>${esc(verify)}</span></li>`,
      src ? `<li class="ui-fact"><span class="ui-fact-k">Source</span><span><a href="${esc(src.url)}" target="_blank" rel="noopener noreferrer">${esc(src.label)}<span class="sr-only"> (opens in a new tab)</span></a>, checked ${esc(fmtDate(bank.checked))}</span></li>` : ""
    ].join("");
  }

  async function copyId() {
    if (!ready) return;
    try {
      await navigator.clipboard.writeText(ready);
    } catch (e) {
      const t = document.createElement("textarea");
      t.value = ready; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch (_) { /* nothing else to try */ }
      t.remove();
    }
    flash(els.copy, "Copied. Paste it into Pay to UPI ID in your app.");
  }

  // Saved QR: the same QR modules as on screen, drawn pixel-exact on a plain white field, inside a
  // light branded card with the bank, the UPI ID and a link back to this page. Nothing is drawn
  // over or around the code itself beyond its white quiet zone.
  const PAGE_URL = "https://avhishek.in/credit-card-upi-id";
  function loadImage(src) {
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fitText(ctx, text, max, font, size) {
    let px = size;
    do { ctx.font = font.replace("{px}", px); px -= 1; } while (ctx.measureText(text).width > max && px > 14);
  }

  // The site's own wordmark (the navbar SVG), as an image for the canvas.
  function wordmarkImage(ink) {
    const svg = document.querySelector(".wordmark .brand-logo-svg");
    if (!svg) return Promise.resolve(null);
    const markup = svg.outerHTML
      .replace(/currentColor/g, ink)
      .replace(/<svg([^>]*?)\swidth="[^"]*"/, "<svg$1")
      .replace(/<svg([^>]*?)\sheight="[^"]*"/, "<svg$1")
      .replace("<svg", `<svg width="4131" height="783"`);
    return loadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(markup));
  }
  // Draw an image into a box, keeping its shape; returns the drawn width.
  function drawFit(ctx, img, x, y, maxW, h, align = "left") {
    if (!img) return 0;
    const ratio = (img.naturalWidth || img.width) / (img.naturalHeight || img.height) || 1;
    let w = h * ratio, hh = h;
    if (w > maxW) { w = maxW; hh = w / ratio; }
    const dx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    ctx.drawImage(img, dx, y + (h - hh) / 2, w, hh);
    return w;
  }

  // Saved QR: a 4K-class PNG (3240 px wide) made to look sharp when shared on WhatsApp.
  // The QR itself is drawn last in raw device pixels: exact modules, whole-pixel module size,
  // a white quiet zone, and nothing on or around the code but its white plate.
  const APPS = [
    ["PhonePe", "/assets/upi-apps/phonepe.svg"],
    ["Google Pay", "/assets/upi-apps/google-pay.svg"],
    ["Paytm", "/assets/upi-apps/paytm.svg"],
    ["CRED", "/assets/brands/cred.webp"],
    ["BHIM", "/assets/upi-apps/bhim.svg"]
  ];
  async function saveQr() {
    if (!ready || !lastQr) return;
    const S = 3;
    const sans = "Geist, system-ui, -apple-system, 'Segoe UI', sans-serif";
    const head = "'Bricolage Grotesque', Geist, system-ui, sans-serif";
    const mono = "'Geist Mono', ui-monospace, Menlo, monospace";
    try {
      await Promise.all([document.fonts.load(`700 52px 'Bricolage Grotesque'`), document.fonts.load(`600 38px 'Geist Mono'`), document.fonts.load(`500 26px Geist`)]);
      await document.fonts.ready;
    } catch (e) { /* draw with fallbacks */ }
    const ORANGE = "#fc6e20", INK = "#18181b", MUTED = "#71717a", LINE = "#e4e4e7";
    const [logo, upiLogo, brandIcon, word, ...apps] = await Promise.all([
      marks[bank.name] ? loadImage(`/assets/bank-logos/${marks[bank.name]}`) : null,
      loadImage("/assets/upi-apps/upi.svg"),
      loadImage("/assets/brand-icon.svg"),
      wordmarkImage(INK),
      ...APPS.map(([, src]) => loadImage(src))
    ]);
    const amount = parseAmount();

    // Layout in 1080-wide units; everything is drawn at S×.
    const W = 1080, cardX = 48, cardY = 48, cardW = W - 96, inner = cardX + 64, innerW = cardW - 128;
    const n = lastQr.getModuleCount();
    const quiet = 4;
    const mod = Math.floor((560 * S) / (n + quiet * 2));   // device pixels per module
    const qrDev = mod * (n + quiet * 2);
    const qrPx = qrDev / S;
    const bandH = 196;
    const upiY = cardY + bandH + 56, upiH = 58;
    const scanY = upiY + upiH + 52;
    const plateY = scanY + 50, platePad = 20, plateS = qrPx + platePad * 2;
    const appsY = plateY + plateS + 58, appsH = 40;
    let y = appsY + appsH + 56;
    const amountY = amount ? y : 0;
    if (amount) y += 108;
    const idY = y, idH = 128;
    const warnY = idY + idH + 20, warnH = 76;
    const footY = warnY + warnH + 48;
    const H = Math.ceil(footY + 112 + cardY);

    const c = document.createElement("canvas");
    c.width = W * S; c.height = H * S;
    const ctx = c.getContext("2d");
    ctx.scale(S, S);
    ctx.imageSmoothingQuality = "high";
    ctx.textBaseline = "alphabetic";

    // Page and card
    ctx.fillStyle = "#f4f4f5"; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.10)"; ctx.shadowBlur = 48 * S; ctx.shadowOffsetY = 16 * S;
    roundRect(ctx, cardX, cardY, cardW, H - cardY * 2, 48); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.restore();

    // Dark bank band with an orange rule under it
    ctx.save();
    roundRect(ctx, cardX, cardY, cardW, H - cardY * 2, 48); ctx.clip();
    ctx.fillStyle = "#111214"; ctx.fillRect(cardX, cardY, cardW, bandH);
    ctx.fillStyle = ORANGE; ctx.fillRect(cardX, cardY + bandH, cardW, 8);
    ctx.restore();
    const logoS = 104, logoY = cardY + (bandH - logoS) / 2;
    if (logo) {
      roundRect(ctx, inner, logoY, logoS, logoS, 26); ctx.fillStyle = "#fff"; ctx.fill();
      ctx.save(); ctx.translate(inner + logoS / 2, logoY + logoS / 2);
      drawFit(ctx, logo, 0, -35, 70, 70, "center");
      ctx.restore();
    }
    const tx = logo ? inner + logoS + 32 : inner;
    ctx.textAlign = "left";
    ctx.fillStyle = "#a1a1aa"; ctx.font = `500 26px ${sans}`;
    ctx.fillText("Credit card bill payment", tx, cardY + bandH / 2 - 14);
    ctx.fillStyle = "#fff"; fitText(ctx, bank.name, cardX + cardW - 64 - tx, `700 {px}px ${head}`, 54);
    ctx.fillText(bank.name, tx, cardY + bandH / 2 + 42);

    // UPI mark and scan prompt
    drawFit(ctx, upiLogo, W / 2, upiY, 300, upiH, "center");
    ctx.textAlign = "center";
    ctx.fillStyle = INK; ctx.font = `650 34px ${sans}`;
    ctx.fillText("Scan to pay with any UPI app", W / 2, scanY);

    // QR plate with orange corner marks outside it
    const px = Math.round(((W - plateS) / 2) * S) / S;
    roundRect(ctx, px, plateY, plateS, plateS, 28); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
    const gap = 18, arm = 54, bx0 = px - gap, by0 = plateY - gap, bx1 = px + plateS + gap, by1 = plateY + plateS + gap;
    ctx.strokeStyle = ORANGE; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.lineJoin = "round";
    [[bx0, by0, 1, 1], [bx1, by0, -1, 1], [bx0, by1, 1, -1], [bx1, by1, -1, -1]].forEach(([x, yy, dx, dy]) => {
      ctx.beginPath(); ctx.moveTo(x, yy + dy * arm); ctx.lineTo(x, yy + dy * 14);
      ctx.quadraticCurveTo(x, yy, x + dx * 14, yy); ctx.lineTo(x + dx * arm, yy); ctx.stroke();
    });

    // UPI apps row
    const appGap = 40, appW = apps.map(img => img ? appsH * ((img.naturalWidth || img.width) / (img.naturalHeight || img.height)) : 0);
    const rowW = appW.reduce((a, b) => a + b, 0) + appGap * (apps.filter(Boolean).length - 1);
    let ax = (W - rowW) / 2;
    apps.forEach((img, i) => {
      if (!img) return;
      if (APPS[i][0] === "CRED") {
        ctx.save(); roundRect(ctx, ax, appsY, appsH, appsH, 10); ctx.clip();
        ctx.drawImage(img, ax, appsY, appsH, appsH); ctx.restore();
      } else ctx.drawImage(img, ax, appsY, appW[i], appsH);
      ax += appW[i] + appGap;
    });

    // Amount, when given
    if (amount) {
      ctx.textAlign = "center";
      ctx.fillStyle = MUTED; ctx.font = `500 24px ${sans}`;
      ctx.fillText("Amount", W / 2, amountY + 4);
      ctx.fillStyle = INK; ctx.font = `700 56px ${head}`;
      ctx.fillText(`₹${amount.toLocaleString("en-IN", { minimumFractionDigits: amount % 1 ? 2 : 0, maximumFractionDigits: 2 })}`, W / 2, amountY + 68);
    }

    // UPI ID box
    ctx.textAlign = "center";
    roundRect(ctx, inner, idY, innerW, idH, 24); ctx.fillStyle = "#f4f4f5"; ctx.fill();
    ctx.fillStyle = MUTED; ctx.font = `500 22px ${sans}`;
    ctx.fillText("UPI ID", W / 2, idY + 42);
    ctx.fillStyle = INK; fitText(ctx, ready, innerW - 64, `600 {px}px ${mono}`, 40);
    ctx.fillText(ready, W / 2, idY + 96);

    // Payee check
    const warn = `Before you pay, check the payee shows ${bank.name}`;
    roundRect(ctx, inner, warnY, innerW, warnH, 20); ctx.fillStyle = "#fff4e5"; ctx.fill();
    ctx.fillStyle = "#9a4a06"; fitText(ctx, warn, innerW - 64, `600 {px}px ${sans}`, 25);
    ctx.fillText(warn, W / 2, warnY + warnH / 2 + 9);

    // Footer: the site's icon and wordmark, and the link
    ctx.strokeStyle = LINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(inner, footY); ctx.lineTo(inner + innerW, footY); ctx.stroke();
    const iconS = 52, fy = footY + 30;
    let fx = inner;
    if (brandIcon) { ctx.drawImage(brandIcon, fx, fy, iconS, iconS); fx += iconS + 16; }
    if (word) drawFit(ctx, word, fx, fy + 10, 220, 34);
    else { ctx.textAlign = "left"; ctx.fillStyle = INK; ctx.font = `700 38px ${sans}`; ctx.fillText("abhishek.", fx, fy + 40); }
    ctx.textAlign = "right"; ctx.fillStyle = MUTED; ctx.font = `500 24px ${sans}`;
    ctx.fillText(PAGE_URL.replace("https://", ""), inner + innerW, fy + 35);

    // QR code: exact modules in device pixels
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const qx = Math.round((px + platePad) * S), qy = Math.round((plateY + platePad) * S);
    ctx.fillStyle = "#fff"; ctx.fillRect(qx, qy, qrDev, qrDev);
    ctx.fillStyle = "#000";
    for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
      if (lastQr.isDark(r, col)) ctx.fillRect(qx + (col + quiet) * mod, qy + (r + quiet) * mod, mod, mod);
    }

    const blob = await new Promise(res => c.toBlob(res, "image/png"));
    const a = document.createElement("a");
    a.download = `upi-${bank.slug}.png`;
    a.href = blob ? URL.createObjectURL(blob) : c.toDataURL("image/png");
    a.click();
    if (blob) setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    flash(els.save, "QR saved. It shows part of your card number, so keep it to yourself.");
  }

  let flashTimer;
  function flash(btn, msg) {
    btn.classList.add("is-done");
    els.status.textContent = msg;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { btn.classList.remove("is-done"); els.status.textContent = ""; }, 2600);
  }

  // Keep only digits while typing. The mobile number shows as 98765 43210 so it's easy to check;
  // card numbers stay unspaced, as the banks' own hints ask. The caret stays after the same digit.
  const groupsFor = (input, n) => (input === els.mobile && n <= 10 ? [5, 5] : null);
  const group = (d, sizes) => {
    if (!sizes) return d;
    const out = [];
    let i = 0;
    for (const size of sizes) { if (i >= d.length) break; out.push(d.slice(i, i + size)); i += size; }
    if (i < d.length) out.push(d.slice(i));
    return out.join(" ");
  };
  const clean = (input, max) => () => {
    const caret = input.selectionStart ?? input.value.length;
    const before = digits(input.value.slice(0, caret)).length;
    const d = digits(input.value).slice(0, max);
    const next = group(d, groupsFor(input, d.length));
    if (next !== input.value) {
      input.value = next;
      let pos = 0, seen = 0;
      while (pos < next.length && seen < before) { if (/\d/.test(next[pos])) seen++; pos++; }
      if (document.activeElement === input) input.setSelectionRange(pos, pos);
    }
    update();
  };
  els.mobile.addEventListener("input", clean(els.mobile, 13));
  els.card.addEventListener("input", clean(els.card, 19));
  els.amount.addEventListener("input", update);
  form.addEventListener("change", e => {
    if (e.target.name === "bank" && bySlug[e.target.value]) {
      setBank(bySlug[e.target.value], false);
      history.replaceState(null, "", `?bank=${e.target.value}`);
    }
  });
  form.addEventListener("submit", e => { e.preventDefault(); copyId(); });
  els.copy.addEventListener("click", copyId);
  els.save.addEventListener("click", saveQr);
  els.pay.addEventListener("click", e => { if (!ready) e.preventDefault(); });

  // Opening a UPI link only does something on a phone with a UPI app, and some apps block links
  // opened from a web page, so it stays a secondary button under Copy UPI ID.
  if (window.matchMedia("(pointer: coarse)").matches) els.pay.hidden = false;

  // Phones: once the UPI ID is complete and the slip is scrolled away, a small dock above the
  // tab bar keeps it one tap away (copy, or jump back to the QR).
  let slipSeen = true;
  function syncDock() {
    if (!els.dock) return;
    const typing = form.contains(document.activeElement) && document.activeElement.matches("input[type=text]");
    const on = !!ready && !slipSeen && !typing;
    els.dock.classList.toggle("is-on", on);
    els.dock.inert = !on;
  }
  if (els.dock && els.slip && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { slipSeen = e.isIntersecting; syncDock(); }, { threshold: 0.25 }).observe(els.slip);
    els.dockCopy.addEventListener("click", async () => {
      await copyId();
      els.dockCopy.classList.add("is-done");
      els.dockCopy.textContent = "Copied";
      setTimeout(() => { els.dockCopy.classList.remove("is-done"); els.dockCopy.textContent = "Copy"; }, 2000);
    });
    form.addEventListener("focusin", syncDock);
    form.addEventListener("focusout", () => setTimeout(syncDock, 0));
    els.dockJump.addEventListener("click", () => {
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      els.slip.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });
  }

  const wanted = new URLSearchParams(location.search).get("bank");
  const start = bySlug[wanted] || banks[0];
  const radio = form.querySelector(`input[name="bank"][value="${start.slug}"]`);
  if (radio) radio.checked = true;
  setBank(start, false);
})();
