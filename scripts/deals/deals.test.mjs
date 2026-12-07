// pnpm test:deals
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { load, bake } from "./build.mjs";
import { sampleDeals } from "./fixtures.mjs";

const { data: real, core: C } = load();
const at = (date, time) => C.istMs(date, time);

test("the real data file is valid", () => {
  assert.deepEqual([...C.validate(real).errors], []);
});

test("the sample fixtures are valid", () => {
  assert.deepEqual([...C.validate(sampleDeals("2026-12-07")).errors], []);
});

test("a drop runs from 00:00 to 23:59:59 India time by default", () => {
  const drop = { source: "cred", date: "2026-12-07", deals: [{ brand: "Zomato", discount: 5 }] };
  const w = C.dropWindow(drop);
  assert.equal(new Date(w.start).toISOString(), "2026-12-06T18:30:00.000Z");
  assert.equal(new Date(w.end).toISOString(), "2026-12-07T18:29:59.000Z");
  assert.equal(C.dropStatus(drop, at("2026-12-06", "23:59")), "upcoming");
  assert.equal(C.dropStatus(drop, at("2026-12-07", "09:00")), "live");
  assert.equal(C.dropStatus(drop, at("2026-12-08", "00:00")), "ended");
});

test("starts, ends and per-deal ends are honoured", () => {
  const drop = { source: "slice", date: "2026-12-07", starts: "12:00", ends: "2026-12-08 10:00", deals: [
    { brand: "Swiggy", discount: 25, cap: 150, ends: "18:00" },
    { brand: "Zepto", flat: 50 },
  ] };
  assert.equal(C.dropStatus(drop, at("2026-12-07", "11:59")), "upcoming");
  assert.equal(C.dropStatus(drop, at("2026-12-07", "19:00")), "live");
  assert.equal(C.dealLive(drop.deals[0], drop, at("2026-12-07", "19:00")), false);
  assert.equal(C.dealLive(drop.deals[1], drop, at("2026-12-08", "09:59")), true);
  assert.equal(C.dropStatus(drop, at("2026-12-08", "10:00")), "ended");
});

test("a drop whose deals are all sold out counts as ended", () => {
  const drop = { source: "cred", date: "2026-12-07", deals: [{ brand: "Zomato", discount: 5, soldOut: true }] };
  assert.equal(C.dropStatus(drop, at("2026-12-07", "09:00")), "ended");
});

test("labels follow the source and never add savings maths", () => {
  const cred = { source: "cred", date: "2026-12-07", deals: [] };
  const slice = { source: "slice", date: "2026-12-07", deals: [] };
  assert.equal(C.dealHeadline({ discount: 29 }, cred), "29% off");
  assert.equal(C.dealHeadline({ discount: 4.5 }, cred), "4.5% off");
  assert.equal(C.dealHeadline({ discount: 25 }, slice), "25% cashback");
  assert.equal(C.dealHeadline({ flat: 50, kind: "off" }, slice), "₹50 off");
  assert.equal(C.dealHeadline({ text: "Buy 1 Get 1" }, cred), "Buy 1 Get 1");
  assert.equal(C.dealDetail({ value: 500 }), "on a ₹500 gift card");
  assert.equal(C.dealDetail({ cap: 150, min: 299 }), "up to ₹150 · on ₹299 or more");
});

test("times read in India time", () => {
  assert.equal(C.fmtTime(at("2026-12-07", "21:00")), "9 PM");
  assert.equal(C.fmtTime(at("2026-12-07", "09:30")), "9:30 AM");
  assert.equal(C.fmtTime(at("2026-12-07", "00:00")), "12 AM");
  assert.equal(C.fmtLeft(5 * 36e5 + 12 * 6e4), "5h 12m");
  assert.equal(C.fmtLeft(48 * 6e4), "48m");
});

test("validation catches missing or doubled figures and bad times", () => {
  const bad = { updated: "2026-12-07", drops: [
    { source: "paytm", date: "2026-12-07", deals: [{ brand: "X", discount: 5 }] },
    { source: "cred", date: "2026-12-07", ends: "25:00", deals: [{ brand: "Y" }, { brand: "Z", discount: 5, flat: 10 }] },
    { source: "cred", date: "2026-12-07", deals: [{ brand: "W", discount: 120 }] },
  ] };
  const { errors } = C.validate(bad);
  assert.ok(errors.some((e) => /source must be/.test(e)));
  assert.ok(errors.some((e) => /ends must be/.test(e)));
  assert.ok(errors.some((e) => /\(Y\): give exactly one/.test(e)));
  assert.ok(errors.some((e) => /\(Z\): give exactly one/.test(e)));
  assert.ok(errors.some((e) => /share the id/.test(e)));
  assert.ok(errors.some((e) => /0 to 100/.test(e)));
});

test("baking splits live and past deals and fills the homepage tile", () => {
  const data = sampleDeals("2026-12-07");
  const pages = { deals: readFileSync(new URL("../../deals.html", import.meta.url), "utf8"), home: readFileSync(new URL("../../home.html", import.meta.url), "utf8") };
  const { deals, home } = bake(data, C, at("2026-12-07", "10:00"), pages);
  const live = deals.match(/<!-- deals:live -->([\s\S]*?)<!-- \/deals:live -->/)[1];
  const past = deals.match(/<!-- deals:past -->([\s\S]*?)<!-- \/deals:past -->/)[1];
  assert.match(live, /Cinepolis/);
  assert.match(live, /Starts 8 Dec, 12 PM/);
  assert.doesNotMatch(live, /Flipkart/);
  assert.match(past, /Flipkart/);
  assert.match(past, /October 2026/);
  assert.match(deals, /<!-- deals:count-all -->3</);
  const tile = home.match(/<!-- deals:home -->([\s\S]*?)<!-- \/deals:home -->/)[1];
  assert.equal((tile.match(/class="bt-coupon"/g) || []).length, 4);
  assert.doesNotMatch(tile, /Zomato/); // sold out
  // After 9 PM the slice drop has ended.
  const late = bake(data, C, at("2026-12-07", "21:30"), pages).deals.match(/<!-- deals:live -->([\s\S]*?)<!-- \/deals:live -->/)[1];
  assert.doesNotMatch(late, /Swiggy/);
});
