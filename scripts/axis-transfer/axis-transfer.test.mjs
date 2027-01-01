// node --test scripts/axis-transfer/axis-transfer.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { loadData, build } from "./build.mjs";

const d = loadData();
const keys = d.cards.map((c) => c.key);

test("27 partners: 18 in Group A, 9 in Group B, unique ids", () => {
  assert.equal(d.partners.length, 27);
  assert.equal(d.partners.filter((p) => p.group === "A").length, 18);
  assert.equal(d.partners.filter((p) => p.group === "B").length, 9);
  assert.equal(new Set(d.partners.map((p) => p.id)).size, 27);
});

test("every partner has a whole-number ratio for all 9 card types", () => {
  for (const p of d.partners) {
    assert.deepEqual(Object.keys(p.r).sort(), [...keys].sort(), p.id);
    for (const k of keys) assert.match(p.r[k], /^\d+:\d+$/, `${p.id} ${k}`);
  }
});

test("old ratios only on the two revised cards, and only where they changed", () => {
  const revised = d.cards.filter((c) => c.revised).map((c) => c.key).sort();
  assert.deepEqual(revised, ["atl", "mb"]);
  for (const p of d.partners) for (const [k, v] of Object.entries(p.was || {})) {
    assert.ok(revised.includes(k), `${p.id} ${k}`);
    assert.notEqual(v, p.r[k], `${p.id} ${k}`);
  }
  assert.equal(d.partners.filter((p) => p.was && p.was.mb).length, 20);
  assert.equal(d.partners.filter((p) => p.was && p.was.atl).length, 17);
});

test("spot checks against Axis's Travel EDGE table (1 Jan 2027)", () => {
  const P = Object.fromEntries(d.partners.map((p) => [p.id, p.r]));
  assert.equal(P.airindia.mb, "5:2"); assert.equal(P.airindia.atl, "2:1"); assert.equal(P.airindia.oth, "20:1");
  assert.equal(P.accor.rm, "5:1"); assert.equal(P.accor.oly, "1:2");
  assert.equal(P.airasia.spr, "5:1"); assert.equal(P.spicejet.spr, "5:1");
  assert.equal(P.indigo.mb, "5:3"); assert.equal(P.indigo.atl, "1:1"); assert.equal(P.indigo.hor, "2:1");
  assert.equal(P.milesandmore.atl, "1:1"); assert.equal(P.hilton.mb, "5:3");
  for (const p of d.partners) { assert.equal(p.r.bp, "5:4"); assert.equal(p.r.iocl, "2:1"); }
});

test("yearly limits: Group A + Group B = total", () => {
  for (const c of d.cards) {
    assert.equal(c.cap[1] + c.cap[2], c.cap[0], c.key);
    if (c.capWas) assert.equal(c.capWas[1] + c.capWas[2], c.capWas[0], c.key);
  }
  const mb = d.cards.find((c) => c.key === "mb");
  assert.deepEqual(mb.cap, [750000, 150000, 600000]);
  assert.deepEqual(mb.capWas, [1000000, 200000, 800000]);
});

test("baked page is up to date", () => {
  const html = fs.readFileSync(new URL("../../calculator/axis-transfer-ratios.html", import.meta.url), "utf8");
  assert.equal(build(html, d), html);
});

test("partner logos exist (only The Postcard has none)", () => {
  for (const p of d.partners) {
    if (!p.logo) { assert.equal(p.id, "postcard"); continue; }
    assert.ok(fs.existsSync(new URL(`../..${p.logo}`, import.meta.url)), p.logo);
  }
});
