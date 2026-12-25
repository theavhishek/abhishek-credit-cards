// Note: data and core are loaded in a vm context, so compare arrays and objects by value (JSON), not deepEqual.
// Tests for /movie-offers: data validation and the savings calculator. Run: pnpm test:movies
import test from "node:test";
import assert from "node:assert/strict";
import { load } from "./bake.mjs";

const { data, core: C, ui } = load();
const TODAY = data.updated;
const base = { platform: "bms", issuer: "icici", cards: ["Test"], cardType: "credit", category: ["movies"], benefit: "x", status: "verified",
  source: { url: "https://example.com", type: "bank" }, accessed: TODAY, verified: TODAY };
const offer = (o) => ({ id: "t", ...base, ...o });
const booking = (o) => ({ price: 300, tickets: 2, platform: "", date: "", today: TODAY, ...o });

test("offer data passes every validation check", () => {
  const { errors } = C.validate(data, TODAY);
  assert.equal(errors.length, 0, errors.join("\n"));
});

test("validation catches broken records", () => {
  const bad = {
    ...data,
    offers: [
      offer({ id: "a", kind: "bogo", capTxn: 200 }),
      offer({ id: "a", kind: "bogo", capTxn: 200, cards: ["Other"] }), // duplicate id
      offer({ id: "b", kind: "percent" }), // percent missing
      offer({ id: "c", kind: "bogo", start: "2026-12-10", end: "2026-12-01" }), // bad dates
      offer({ id: "d", kind: "bogo", status: "listed", capTxn: 100, verified: undefined }), // listed with figures
      offer({ id: "e", kind: "percent", percent: 10, capTxn: 500, monthCap: 300 }), // cap conflict
      offer({ id: "f", kind: "bogo", issuer: "nope" }), // unknown issuer
      offer({ id: "g", kind: "bogo", cards: ["ICICI Bank Coral"] }), // issuer repeated in card name
      offer({ id: "h", kind: "bogo", capTxn: 100, uses: { count: 1, per: "month" }, monthCap: 500 }), // unreachable monthly cap
      offer({ id: "i", kind: "flat", flat: 100, status: "app", source: { url: "https://x.in", type: "bank" } }), // app needs app source
      offer({ id: "j", kind: "bogo", verified: undefined }), // verified without date
      offer({ id: "k", kind: "bogo", cards: ["Test"], benefit: "x" }), // duplicate of a
    ],
  };
  const { errors } = C.validate(bad, TODAY);
  const has = (id, re) => assert.ok(errors.some((e) => e.startsWith(id + ":") && re.test(e)), `${id} should fail with ${re}`);
  has("a", /duplicate id/); has("b", /without percent/); has("c", /start is after end/); has("d", /can’t carry figures/);
  has("e", /capTxn is above monthCap/); has("f", /unknown issuer/); has("g", /repeats the issuer/); has("h", /monthCap 500/);
  has("i", /app status/); has("j", /need a verified date/); has("k", /duplicate of/);
});

test("expired offers are flagged and hidden; missing end is not treated as confirmed ongoing", () => {
  const o = offer({ kind: "bogo", capTxn: 200, end: "2026-11-20" });
  assert.equal(C.effectiveStatus(o, TODAY), "expired");
  assert.ok(C.validate({ ...data, offers: [o] }, TODAY).warnings.some((w) => /ended/.test(w)));
  assert.equal(C.evaluate(o, booking({})), null);
  assert.equal(C.effectiveStatus(offer({ kind: "bogo" }), TODAY), "verified");
  assert.equal(C.endingSoon(offer({ kind: "bogo" }), TODAY), false);
});

test("today is computed in India time", () => {
  assert.equal(C.todayIST(new Date("2026-11-30T19:00:00Z")), "2026-12-01"); // 00:30 IST
  assert.equal(C.todayIST(new Date("2026-11-30T18:00:00Z")), "2026-11-30"); // 23:30 IST
});

test("BOGO: one free ticket per booking, capped", () => {
  const o = offer({ kind: "bogo", capTxn: 200, minTickets: 2 });
  assert.equal(C.evaluate(o, booking({ price: 300, tickets: 2 })).discount, 200);
  assert.equal(C.evaluate(o, booking({ price: 150, tickets: 2 })).discount, 150);
  assert.equal(C.evaluate(o, booking({ price: 300, tickets: 5 })).discount, 200);
  const single = C.evaluate(o, booking({ tickets: 1 }));
  assert.equal(single.eligible, false);
  assert.match(single.reason, /2 tickets/);
});

test("BOGO without a stated minimum still needs two tickets", () => {
  const r = C.evaluate(offer({ kind: "bogo", capTxn: 500 }), booking({ tickets: 1 }));
  assert.equal(r.eligible, false);
});

test("percent: capped per booking and per month; uncapped is flagged", () => {
  assert.equal(C.evaluate(offer({ kind: "percent", percent: 25, capTxn: 100 }), booking({ price: 300, tickets: 2 })).discount, 100);
  assert.equal(C.evaluate(offer({ kind: "percent", percent: 25, capTxn: 100 }), booking({ price: 150, tickets: 2 })).discount, 75);
  assert.equal(C.evaluate(offer({ kind: "percent", percent: 10, monthCap: 50 }), booking({ price: 400, tickets: 2 })).discount, 50);
  const r = C.evaluate(offer({ kind: "percent", percent: 10 }), booking({}));
  assert.equal(r.discount, 60);
  assert.ok(r.conditions.some((c) => /No cap/.test(c)));
});

test("flat: minimum booking amount and never more than the total", () => {
  const o = offer({ kind: "flat", flat: 125, minAmount: 500 });
  assert.equal(C.evaluate(o, booking({ price: 200, tickets: 2 })).eligible, false);
  assert.equal(C.evaluate(o, booking({ price: 250, tickets: 2 })).discount, 125);
  assert.equal(C.evaluate(offer({ kind: "flat", flat: 500 }), booking({ price: 200, tickets: 1 })).discount, 200);
});

test("single-ticket bookings only match offers that allow one ticket", () => {
  const { results } = C.rank(data.offers, booking({ price: 250, tickets: 1 }));
  for (const r of results) {
    assert.ok(!r.offer.minTickets || r.offer.minTickets <= 1, r.offer.id);
    assert.notEqual(r.offer.kind, "bogo", r.offer.id);
  }
});

test("free tickets: per-ticket cap and spend tiers are conditions", () => {
  const o = offer({ kind: "free", freeTickets: 2, capTicket: 250, tiers: [{ spend: 10000, freeTickets: 1 }, { spend: 15000, freeTickets: 2 }],
    spend: { amount: 10000, period: "billing-cycle", text: "₹10,000 a month" } });
  const r = C.evaluate(o, booking({ price: 300, tickets: 2 }));
  assert.equal(r.discount, 500);
  assert.equal(r.conditional, true);
  assert.ok(r.conditions.some((c) => /15,000/.test(c)));
  assert.equal(C.evaluate(o, booking({ price: 200, tickets: 1 })).discount, 200);
});

test("days: a show date on the wrong day doesn't fit; no date makes it a condition", () => {
  const o = offer({ kind: "bogo", capTxn: 200, days: [0, 6] });
  assert.equal(C.evaluate(o, booking({ date: "2026-11-25" })).eligible, false); // Wednesday
  assert.equal(C.evaluate(o, booking({ date: "2026-11-28" })).eligible, true); // Saturday
  assert.ok(C.evaluate(o, booking({})).conditions.includes("Only Sat and Sun"));
});

test("spend requirements are never assumed met", () => {
  const o = offer({ kind: "bogo", capTxn: 500, spend: { amount: 25000, period: "prev-quarter", text: "₹25,000 last quarter" } });
  const r = C.evaluate(o, booking({}));
  assert.equal(r.conditional, true);
  assert.match(r.conditions[0], /25,000/);
  const ranked = C.rank([o], booking({}), { hideConditional: true });
  assert.equal(ranked.results.length, 0);
});

test("cashback and points are not counted as instant discounts", () => {
  const cb = offer({ kind: "cashback", percent: 10, capTxn: 200 });
  const r = C.evaluate(cb, booking({}));
  assert.equal(r.instant, false);
  assert.equal(r.payable, r.total);
  assert.equal(C.rank([cb], booking({})).results.length, 0);
  assert.equal(C.rank([cb], booking({}), { includeLater: true }).results.length, 1);
  assert.equal(C.evaluate(offer({ kind: "rewards" }), booking({})).discount, null);
});

test("listed, needs-checking, upcoming and welcome offers stay out of the calculator", () => {
  for (const o of [offer({ kind: "bogo", status: "listed" }), offer({ kind: "bogo", status: "needs" }),
    offer({ kind: "bogo", capTxn: 200, start: "2027-01-01" }), offer({ kind: "flat", flat: 500, scope: "welcome" })]) {
    assert.equal(C.evaluate(o, booking({})), null, JSON.stringify(o));
  }
});

test("ranking puts the biggest instant saving first and respects platform and category", () => {
  const { results } = C.rank(data.offers, booking({ price: 400, tickets: 2, platform: "district" }));
  assert.ok(results.length > 5);
  for (let i = 1; i < results.length; i++) assert.ok(results[i - 1].discount >= results[i].discount);
  assert.ok(results.every((r) => r.offer.platform === "district" && r.offer.category.includes("movies")));
});

test("real data: corrected offers carry their verified conditions", () => {
  const get = (pred) => data.offers.find(pred);
  const eternal = get((o) => o.cards.includes("Eternal SBI"));
  assert.equal(eternal.capTxn, 200);
  assert.equal(JSON.stringify(eternal.uses), JSON.stringify({ count: 1, per: "month" }));
  assert.match(get((o) => o.cards.includes("FIRST Millennia")).spend.text, /previous calendar month/);
  assert.ok(data.offers.filter((o) => o.issuer === "icici" && o.platform === "bms" && o.status === "verified").every((o) => o.spend?.amount === 25000 || o.cardType === "debit"));
  const coral = get((o) => o.issuer === "icici" && o.platform === "pvr" && o.cards[0] === "Coral" && o.cardType === "credit");
  assert.equal(coral.changes[0].date, "2026-12-15");
  assert.equal(coral.end, "2026-12-14");
  assert.equal(get((o) => o.cards.includes("PLAY") && o.kind === "free").spend.amount, 5000);
  assert.ok(!data.offers.some((o) => o.issuer === "rupay"), "RuPay offers belong to their issuing banks");
});

test("baked lists render every shown offer once", () => {
  const html = ui.listHTML(data, "checked", TODAY) + ui.listHTML(data, "listed", TODAY);
  const ids = [...html.matchAll(/data-id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  const shown = data.offers.filter((o) => C.isShown(C.effectiveStatus(o, TODAY)));
  assert.equal(ids.length, shown.length);
});

test("search matches aliases and spellings", () => {
  const words = (pred) => C.searchWords(data.offers.find(pred), data);
  assert.ok(words((o) => o.cards.some((c) => /^MMT/.test(c))).includes("makemytrip"));
  assert.ok(words((o) => o.cards.includes("Live+")).includes("live plus"));
  assert.ok(words((o) => o.issuer === "sc").includes("stanchart"));
  assert.equal(C.queryTerms("  Live+  HSBC ").join(","), "live,plus,hsbc");
});

test("BIN search: first 6 to 9 digits, spaces allowed, prefix either way", () => {
  assert.equal(C.binQuery("4114 6061 2345 6789"), "411460612");
  assert.equal(C.binQuery("41114-606"), "41114606");
  assert.equal(C.binQuery("12345"), "");
  assert.equal(C.binQuery("Axis 411146"), "");
  assert.ok(C.binMatch(["41114606"], "411146061"));
  assert.ok(C.binMatch(["532113993"], "532113"));
  assert.ok(!C.binMatch(["41114606"], "41114607"));
  assert.ok(!C.binMatch([], "411146"));
  const hit = data.offers.filter((o) => C.binMatch(o.bins, C.binQuery("4111 4606 0000 0000")));
  assert.deepEqual(JSON.stringify(hit.map((o) => o.id)), JSON.stringify(["district-axis-select-bogo"]));
  const html = [...new Set(data.offers.map((o) => o.platform))].map((p) => ui.listHTML(data, p, TODAY)).join("");
  assert.ok(html.includes('data-bins="41114606"'), "BINs baked into list data");
  assert.ok(/Only cards whose number starts with this BIN: <span class="mo-bin">41114606<\/span>/.test(html), "BINs shown under Full terms");
});

test("validation rejects bad BINs", () => {
  const bad = { ...data, offers: [offer({ id: "x", kind: "bogo", bins: ["12345"] }), offer({ id: "y", kind: "bogo", cards: ["Y"], bins: ["411146", "411146"] }), offer({ id: "z", kind: "bogo", cards: ["Z"], bins: [] })] };
  const { errors } = C.validate(bad, TODAY);
  assert.ok(errors.some((e) => /^x:.*6 to 9 digit/.test(e)));
  assert.ok(errors.some((e) => /^y:.*duplicates/.test(e)));
  assert.ok(errors.some((e) => /^z:.*6 to 9 digit/.test(e)));
});

test("BIN search: exact vs possible matches, full card numbers flagged", () => {
  assert.ok(C.binExact(["404652618"], "404652618"));
  assert.ok(!C.binExact(["404652618"], "404652"), "6 typed digits is only a possible match for a 9-digit BIN");
  assert.ok(C.binMatch(["404652618"], "404652"));
  assert.ok(C.binTooLong("4046 5261 8000 0000"));
  assert.ok(!C.binTooLong("404652618"));
});

test("calculator edge cases from the re-audit", () => {
  const ev = (o, b) => C.evaluate(offer(o), booking(b));
  assert.equal(ev({ kind: "bogo", capTxn: 500 }, { price: 300, tickets: 1 }).eligible, false);
  assert.equal(ev({ kind: "bogo", capTxn: 500 }, { price: 150, tickets: 2 }).discount, 150);
  assert.equal(ev({ kind: "bogo", capTxn: 250 }, { price: 700, tickets: 2 }).discount, 250);
  assert.equal(ev({ kind: "bogo", capTicket: 250 }, { price: 300, tickets: 4 }).discount, 250, "one free ticket per booking by default");
  assert.equal(ev({ kind: "bogo", capTicket: 800, freeTickets: 3 }, { price: 300, tickets: 4 }).discount, 600, "two pairs, two free tickets");
  assert.equal(ev({ kind: "flat", flat: 100, minAmount: 500 }, { price: 200, tickets: 2 }).eligible, false);
  assert.equal(ev({ kind: "percent", percent: 25, capTxn: 100 }, { price: 400, tickets: 2 }).discount, 100);
  assert.equal(ev({ kind: "bogo", capTxn: 200, start: "2099-01-01" }, {}), null, "future campaign left out");
  const nocap = ev({ kind: "bogo" }, {});
  assert.ok(nocap.conditional && nocap.conditions.some((c) => /No cap/.test(c)), "missing cap is flagged, not assumed");
  const conf = ev({ kind: "bogo", capTxn: 200, uses: { count: 2, per: "month" }, conflict: "Two figures." }, {});
  assert.ok(conf.conditional && conf.conditions.some((c) => /contradict/.test(c)));
  assert.equal(C.maxPerMonth(offer({ kind: "bogo", capTxn: 200, uses: { count: 2, per: "month" }, conflict: "x" })), null, "no monthly total when terms conflict");
  const bins = ev({ kind: "bogo", capTxn: 200, bins: ["411146"] }, {});
  assert.ok(bins.conditional, "BIN-limited offers are conditional");
  const pts = ev({ kind: "rewards" }, {});
  assert.ok(!pts || !pts.instant, "points never reduce the price");
});

test("re-audit data fixes", () => {
  const by = Object.fromEntries(data.offers.map((o) => [o.id, o]));
  for (const id of ["district-axis-my-zone-bogo", "district-axis-select-bogo", "district-axis-privilege-bogo"]) assert.equal(by[id].spend.period, "prev-3-months");
  assert.equal(by["pvr-sbi-aurum-rewards"].kind, "rewards");
  assert.ok(by["bms-rbl-platinum-shopgain-bogo"].conflict);
  assert.equal(C.maxPerMonth(by["bms-yes-marquee-bogo"]), 2400);
  assert.equal(C.maxPerMonth(by["bms-hdfc-diners-club-privilege-bogo"]), 500);
  assert.ok(by["bms-indusind-duo-bogo"].conflict);
});

test("GoSats prepaid: prepaid card type, calculator, BIN, categories and expiry", () => {
  const o = data.offers.find((x) => x.id === "bms-gosats-prepaid-bogo");
  assert.equal(o.cardType, "prepaid");
  const r = C.evaluate(o, booking({ price: 300, tickets: 2, platform: "bms", today: "2026-11-25" }));
  assert.equal(r.discount, 250);
  assert.ok(C.evaluate(o, booking({ price: 300, tickets: 2, category: "events", today: "2026-11-25" })), "events count");
  assert.equal(C.evaluate(o, booking({ price: 300, tickets: 1, today: "2026-11-25" })).eligible, false);
  assert.equal(C.evaluate(o, booking({ price: 300, tickets: 2, today: "2026-12-01" })), null, "gone after 30 Nov");
  assert.ok(C.binExact(o.bins, C.binQuery("4832 9306 1111")));
  assert.ok(C.validate({ ...data, offers: [offer({ id: "p", kind: "bogo", cardType: "gift" })] }, TODAY).errors.some((e) => /cardType/.test(e)));
});

test("card images: only the offer's first card, matched on bank and card type", () => {
  const art = (o) => C.cardArt(offer(o), data);
  assert.equal(art({ issuer: "sbi", cards: ["AURUM", "ELITE"] }).src, "/assets/movie-offers/cards/sbi-aurum.webp");
  assert.equal(art({ issuer: "icici", cards: ["HPCL Titanium", "Coral"] }), null);
  assert.equal(art({ issuer: "icici", cardType: "debit", cards: ["Coral"] }), null);
  const bad = { ...data, cardArt: { "nobank|credit|X": { file: "x.png", shape: "square" } } };
  assert.equal(C.validate(bad, TODAY).errors.filter((e) => e.startsWith("cardArt")).length, 3);
});

test("booking-day limits stay a condition and never exclude a show date", () => {
  const o = offer({ kind: "bogo", capTxn: 250, bookDays: [6] });
  const wed = C.evaluate(o, booking({ date: "2026-12-23" })); // Wednesday show, booked on a Saturday
  assert.equal(wed.eligible, true);
  assert.ok(wed.conditions.includes("Book on Saturdays only"));
  assert.ok(C.validate({ ...data, offers: [offer({ id: "b", kind: "bogo", bookDays: [9] })] }, TODAY).errors.some((e) => /bookDays/.test(e)));
});

test("16 Dec 2026 verified update: representative bookings", () => {
  const by = Object.fromEntries(data.offers.map((o) => [o.id, o]));
  const ev = (id, b) => C.evaluate(by[id], booking(b));
  // Axis Burgundy debit: separate movie (₹500) and event (₹1,000) quotas, 4 a month each
  assert.equal(ev("bms-axis-burgundy-debit-bogo", { price: 700, tickets: 2 }).discount, 500);
  assert.equal(ev("bms-axis-burgundy-debit-bogo-2", { price: 1500, tickets: 2, category: "events" }).discount, 1000);
  assert.equal(C.maxPerMonth(by["bms-axis-burgundy-debit-bogo"]) + C.maxPerMonth(by["bms-axis-burgundy-debit-bogo-2"]), 6000);
  assert.equal(ev("bms-axis-burgundy-debit-bogo", { tickets: 2, category: "events" }), null, "movie record doesn't count events");
  // YES Private credit: uncapped free ticket is flagged; Private Prime capped at ₹250
  const yp = ev("bms-yes-yes-private-bogo", { price: 900, tickets: 2 });
  assert.equal(yp.discount, 900);
  assert.ok(yp.conditions.some((c) => /No cap/.test(c)));
  assert.equal(ev("bms-yes-private-prime-bogo", { price: 900, tickets: 2 }).discount, 250);
  assert.equal(ev("bms-yes-private-events-percent", { price: 1500, tickets: 2, category: "events" }).discount, 1000);
  // YES Private debit Mastercard: ₹1,200 a free ticket
  assert.equal(ev("bms-yes-private-debit-mastercard-bogo", { price: 1500, tickets: 2 }).discount, 1200);
  // IDFC Private: direct ₹750, never more than the booking
  assert.equal(ev("bms-idfc-private-flat", { price: 300, tickets: 2 }).discount, 600);
  assert.equal(ev("bms-idfc-private-flat", { price: 600, tickets: 2 }).discount, 750);
  assert.equal(C.maxPerMonth(by["bms-idfc-private-flat"]), 1500);
  // SC Beyond ₹2,000 a month, HSBC Premier ₹1,500 a month
  assert.equal(C.maxPerMonth(by["bms-sc-beyond-bogo"]), 2000);
  assert.equal(C.maxPerMonth(by["bms-hsbc-premier-mastercard-bogo"]), 1500);
  // HDFC Times Platinum 50% up to ₹600; Times 25% up to ₹350
  assert.equal(ev("bms-hdfc-times-platinum-percent", { price: 500, tickets: 2 }).discount, 500);
  assert.equal(ev("bms-hdfc-times-platinum-percent", { price: 800, tickets: 2 }).discount, 600);
  assert.equal(ev("bms-hdfc-times-card-percent", { price: 800, tickets: 2 }).discount, 350);
  // Kotak 811 Infinity needs a ₹400 booking; Kotak Cashback+ BMS needs ₹299
  assert.equal(ev("bms-kotak-811-infinity-debit-bogo", { price: 180, tickets: 2 }).eligible, false);
  assert.equal(ev("bms-kotak-811-infinity-debit-bogo", { price: 400, tickets: 2 }).discount, 300);
  assert.equal(ev("bms-kotak-cashback-percent", { price: 140, tickets: 2 }).eligible, false);
  assert.equal(ev("bms-kotak-cashback-percent", { price: 400, tickets: 2 }).discount, 150);
  // DBS Vantage and HSBC Saturday: booking-day rule is a condition; conflicts block a monthly total
  const dbs = ev("bms-dbs-vantage-bogo", { price: 600, tickets: 2, date: "2026-12-23" });
  assert.equal(dbs.eligible, true);
  assert.equal(dbs.discount, 500);
  assert.ok(dbs.conditions.includes("Book on Fri, Sat, Sun only") && dbs.conditional);
  assert.equal(C.maxPerMonth(by["bms-dbs-vantage-bogo"]), null);
  assert.equal(by["bms-dbs-vantage-bogo"].end, "2027-03-31");
  assert.ok(ev("bms-hsbc-credit-cards-bogo", { price: 400, tickets: 2 }).conditions.includes("Book on Saturdays only"));
  // Flat RuPay debit and credit offers: 2 tickets minimum, quarterly and yearly limits
  assert.equal(ev("bms-sbibank-government-rupay-debit-flat", { price: 300, tickets: 1 }).eligible, false);
  assert.equal(ev("bms-sbibank-wealth-rupay-select-debit-flat", { price: 300, tickets: 2 }).discount, 500);
  assert.equal(C.usesText(by["bms-sbibank-nari-shakti-platinum-debit-flat"]), "Once a year");
  assert.equal(C.usesText(by["bms-karnataka-family-select-debit-flat"]), "Once a quarter");
  assert.equal(ev("bms-boi-rupay-platinum-flat", { price: 300, tickets: 2, category: "events" }).discount, 250);
  // IndusInd assured tickets: per-ticket caps, half-yearly limits
  assert.equal(ev("bms-indusind-heritage-metal-free", { price: 1200, tickets: 4 }).discount, 4000);
  assert.equal(ev("bms-indusind-tiger-free", { price: 600, tickets: 2 }).discount, 500);
  assert.equal(C.usesText(by["bms-indusind-samman-rupay-free"]), "Up to 1 free ticket every 6 months");
  // Reliance SBI PRIME: one ticket up to ₹250
  assert.equal(ev("bms-sbi-reliance-sbi-card-prime-free", { price: 300, tickets: 2 }).discount, 250);
  // AU Zenith+: bank says ongoing, BookMyShow page ended: conflict kept
  assert.ok(by["bms-au-zenith-bogo"].conflict && !by["bms-au-zenith-bogo"].end);
  // Eternal SBI: 10% on District shares the ₹2,000 cap; the movie BOGO stays separate
  assert.equal(ev("district-sbi-eternal-sbi-percent", { price: 400, tickets: 2 }).discount, 80);
  assert.equal(by["district-sbi-eternal-sbi-bogo"].capTxn, 200);
  // IDFC Classic and Millennia: 1 ticket is enough, code IDFCCCFM
  const idfc = by["district-idfc-first-millennia-percent"];
  assert.ok(idfc.cards.includes("FIRST Classic") && idfc.code === "IDFCCCFM");
  assert.equal(ev("district-idfc-first-millennia-percent", { price: 300, tickets: 1 }).discount, 75);
  // HDFC PIXEL Times stays at ₹750 a month
  assert.equal(C.maxPerMonth(by["bms-hdfc-pixel-times-percent"]), 750);
  // No YES Private credit BIN is assigned to one variant
  assert.ok(!by["bms-yes-yes-private-bogo"].bins && !by["bms-yes-private-prime-bogo"].bins);
});

test("card text: the note never repeats the headline, and quick facts never repeat the note", () => {
  assert.equal(C.cardNote(offer({ kind: "bogo", capTxn: 500, benefit: "Buy 1 ticket, get 1 free, up to ₹500 off" })), "");
  assert.equal(C.cardNote(offer({ kind: "percent", percent: 25, benefit: "25% off movie tickets, up to ₹100" })), "");
  assert.equal(C.cardNote(offer({ kind: "bogo", capTxn: 500, benefit: "Buy 1 ticket, get 1 free at INOX, up to ₹500 off" })), "Buy 1 ticket, get 1 free at INOX, up to ₹500 off");
  assert.equal(C.cardNote(offer({ kind: "flat", status: "listed", benefit: "Flat ₹100 off" })), "Flat ₹100 off", "a listed offer always shows its own words");
  const free = offer({ kind: "free", freeTickets: 2, capTicket: 250, uses: { count: 1, per: "month" }, benefit: "2 free tickets a month, up to ₹250 each" });
  assert.equal(C.quickFacts(free, C.cardNote(free)).length, 0);
  assert.equal(C.quickFacts(free).length, 2);
});

test("nothing is lost when a card is short: every figure is still in the baked offer", () => {
  const html = ui.listHTML(data, "checked", TODAY) + ui.listHTML(data, "listed", TODAY);
  const text = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const items = Object.fromEntries(html.split('<li class="mo-item"').slice(1).map((h) => [h.match(/data-id="([^"]+)"/)[1], h]));
  for (const o of data.offers.filter((x) => C.isShown(C.effectiveStatus(x, TODAY)))) {
    const h = items[o.id];
    const need = [o.benefit, o.terms, o.conflict, o.code, o.cinemas, o.spend?.text, C.usesText(o), o.source.url, o.end && C.fmtDate(o.end), o.minAmount && C.inr(o.minAmount), ...o.cards, ...(o.bins || []), ...(o.changes || []).map((c) => c.text)];
    for (const n of need.filter(Boolean)) assert.ok(h.includes(text(n)), `${o.id} is missing "${n}"`);
  }
});

test("default order: the first offers come from different banks", () => {
  const list = C.spread(data.offers.filter((o) => C.isChecked(C.effectiveStatus(o, TODAY))), data, TODAY);
  const first = list.slice(0, 18).map((o) => o.issuer);
  assert.equal(new Set(first).size, first.length);
  assert.equal(list.length, new Set(list.map((o) => o.id)).size);
});
