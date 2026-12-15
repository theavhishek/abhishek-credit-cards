// Tests for the transaction charges engine: pnpm test:charges
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";

const require = createRequire(import.meta.url);
const Tx = require("../../assets/tx-charges-core.js");
const root = new URL("../../", import.meta.url);
const data = JSON.parse(readFileSync(new URL("data/transaction-charges/transaction-charges.json", root), "utf8"));
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(readFileSync(new URL("assets/tx-charges-data.js", root), "utf8"), ctx);
const D = ctx.window.TX_CHARGES;
const raw = Object.fromEntries(data.rules.map((r) => [r.id, r]));
const today = data.as_of;
const fee = (id, amount, prior = 0) => Tx.compute(raw[id], { amount, prior, today });

test("every validation case in the dataset", () => {
  for (const v of data.validation_cases) {
    const res = fee(v.rule_id, v.input_amount_inr);
    assert.equal(res.total, v.expected_fee_incl_gst_inr, `${v.rule_id} @ ${v.input_amount_inr}`);
  }
});

test("gt and gte at the exact threshold", () => {
  assert.equal(fee("r003", 10000).kind, "free"); // HDFC: more than ₹10,000
  assert.equal(fee("r008", 10000).total, 118); // Axis: ₹10,000 or more
  assert.equal(fee("r033", 50000).kind, "free"); // AU: exactly ₹50,000 isn't charged
});

test("aggregate rules: crossing the limit charges the whole period", () => {
  const r = fee("r007", 20000, 40000); // SBI utility, cycle total ₹60,000
  assert.equal(r.periodFee, 600);
  assert.equal(r.fee, 600);
  assert.equal(r.total, 708);
  assert.ok(r.crossedNow);
  const after = fee("r007", 10000, 60000); // already over: only this payment's 1%
  assert.equal(after.fee, 100);
});

test("excess rules: only the part above the limit", () => {
  assert.equal(fee("r022", 5000, 10000).fee, 50); // Kotak wallet
  assert.equal(fee("r024", 10000, 30000).fee, 50); // Kotak ₹35k group: 40,000 - 35,000
});

test("monthly cap applies to the whole month", () => {
  const r = fee("r003", 100000, 450000); // HDFC wallet, month ₹5.5 lakh → capped at ₹4,999
  assert.equal(r.periodFee, 4999);
  assert.equal(r.fee, 4999 - 4500);
});

test("HDFC business wallet: ₹10,000 calendar-month limit, whole total, ₹4,999 cap", () => {
  assert.equal(fee("r125", 10000).fee, 0);
  assert.equal(fee("r125", 10001).fee, 100.01);
  assert.equal(fee("r125", 1, 10000).fee, 100.01);
  const r = fee("r125", 100000, 450000);
  assert.equal(r.periodFee, 4999);
  assert.equal(r.fee, 4999 - 4500);
});

test("unclear, conflicting and unlisted rules never return a number", () => {
  for (const id of ["r017", "r021", "r035", "r039", "r013", "r014", "r015", "r019", "r028", "r032", "r042", "r045"]) {
    const r = fee(id, 100000);
    assert.equal(r.total, null, id);
    assert.notEqual(r.kind, "free", id);
  }
  assert.equal(Tx.compute(null, { amount: 1000 }).kind, "unmapped");
});

test("exempt rules are zero", () => {
  for (const id of ["r023", "r027", "r031", "r043"]) assert.equal(fee(id, 100000).kind, "exempt", id);
});

test("future rules don't apply before their date", () => {
  const future = { ...raw.r001, effective_from: "2099-01-01" };
  assert.equal(Tx.compute(future, { amount: 10000, today }).kind, "upcoming");
});

test("card resolution: specific card first, unknown cards never borrow a rule", () => {
  const pick = (issuer, card, cat) => Tx.resolve(D.rules, issuer, card, cat, today).rule?.id ?? null;
  assert.equal(pick("Kotak Mahindra Bank", "League Platinum", "utility"), "r024");
  assert.equal(pick("Kotak Mahindra Bank", "White Signature", "utility"), "r026");
  assert.equal(pick("Kotak Mahindra Bank", "Kotak Private", "wallet"), "r023");
  assert.equal(pick("Kotak Mahindra Bank", null, "utility"), null);
  assert.equal(pick("Kotak Mahindra Bank", null, "wallet"), "r022");
  assert.equal(pick("Axis Bank", "Scapia", "wallet"), "r010");
  assert.equal(pick("Axis Bank", null, "wallet"), "r008");
  assert.equal(pick("IDFC FIRST Bank", "FIRST Private", "utility"), "r031");
  assert.equal(pick("IDFC FIRST Bank", "Gaj", "utility"), "r030");
  assert.equal(pick("IDFC FIRST Bank", null, "utility"), "r029");
  assert.equal(pick("HDFC Bank", "Business card", "utility"), "r005");
  assert.equal(pick("HDFC Bank", "Business card", "wallet"), "r125");
  assert.equal(pick("HDFC Bank", null, "wallet"), "r003");
  assert.equal(pick("Kotak Mahindra Bank", "Zepto Kotak", "utility"), "r024");
  assert.equal(pick("Kotak Mahindra Bank", "Kotak Air", "utility"), "r025");
  assert.equal(pick("Kotak Mahindra Bank", "Kotak Air+ Prime", "utility"), "r026");
  for (const gone of ["6E Rewards IndiGo", "6E Rewards XL IndiGo", "Veer Select", "Veer Platinum"]) assert.equal(pick("Kotak Mahindra Bank", gone, "utility"), null, gone);
  assert.equal(pick("HDFC Bank", null, "utility"), "r004");
  assert.equal(pick("YES Bank", "Niyo", "utility"), "r014");
  assert.equal(pick("YES Bank", null, "utility"), "r015");
  assert.equal(pick("BOBCARD", "OneCard", "wallet"), null);
  assert.equal(pick("BOBCARD", "OneCard", "utility"), null);
  assert.equal(pick("BOBCARD", "Etihad", "utility"), "r037");
  assert.equal(pick("Federal Bank", "Scapia", "utility"), "r017");
  assert.equal(pick("Federal Bank", null, "wallet"), "r018");
});

test("every bank has a card list and a logo", () => {
  assert.equal(D.issuers.length, 14);
  for (const i of D.issuers) {
    assert.ok(i.logo && i.slug && i.general_label, i.issuer);
    assert.ok(readFileSync(new URL(`assets/bank-logos/${i.logo}`, root)).length > 0, i.logo);
  }
});
