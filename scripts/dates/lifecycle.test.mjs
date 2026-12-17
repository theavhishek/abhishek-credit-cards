// The site has several date helpers (updates, movie offers, deals, recap, lifecycle).
// They must agree on India time, so a day ends at 23:59:59 IST everywhere.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const L = require("../../assets/lifecycle.js");
const U = require("../../assets/updates-core.js");

const ist = (s) => Date.parse(s + "+05:30");

test("a date-only end lasts to the end of that IST day", () => {
  assert.equal(L.windowState({ ends: "2026-12-31" }, ist("2026-12-31T23:59:59")), "active");
  assert.equal(L.windowState({ ends: "2026-12-31" }, ist("2027-01-01T00:00:00")), "ended");
  // 31 Dec 20:00 UTC is already 1 Jan in India.
  assert.equal(L.windowState({ ends: "2026-12-31" }, Date.parse("2026-12-31T20:00:00Z")), "ended");
});

test("starts, manual states and timestamps", () => {
  assert.equal(L.windowState({ starts: "2026-11-13", ends: "2026-12-31" }, ist("2026-11-12T23:00:00")), "upcoming");
  assert.equal(L.windowState({ starts: "2026-11-13 10:00" }, ist("2026-11-13T10:00:00")), "active");
  assert.equal(L.windowState({ ends: "2026-12-01", status: "postponed" }, ist("2027-01-01T00:00:00")), "postponed");
  assert.equal(L.windowState({ ends: "2026-12-01", status: "withdrawn" }, ist("2026-11-01T00:00:00")), "withdrawn");
  assert.equal(L.windowState({ ends: "2027-01-01T00:00:00+05:30" }, ist("2027-01-01T00:00:01")), "ended");
});

test("agrees with updates-core on when an offer ends", () => {
  for (const end of ["2026-12-31", "2026-12-31 18:00"]) {
    for (const now of [ist("2026-12-31T17:59:00"), ist("2026-12-31T18:00:01"), ist("2026-12-31T23:59:59"), ist("2027-01-01T00:00:01")]) {
      const a = L.windowState({ ends: end }, now) === "ended";
      const b = U.offerStatus({ ends: end, verified: "2026-12-01" }, now) === "expired";
      assert.equal(a, b, `${end} at ${new Date(now).toISOString()}`);
    }
  }
});

test("todayIST and event days", () => {
  assert.equal(L.todayIST(Date.parse("2026-12-14T18:31:00Z")), "2026-12-15");
  assert.equal(L.dayState("2026-12-15", ist("2026-12-15T00:00:00")), "today");
  assert.equal(L.dayState("2026-12-14", ist("2026-12-15T00:00:00")), "past");
  assert.equal(L.dayState("2026-12-16", ist("2026-12-15T23:59:00")), "future");
});

// Inspect the shipped markup so hand-written pages and generated articles get the same check.
test("profile and article schema dates are valid timezone-qualified datetimes", () => {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const types = new Set(["ProfilePage", "Article", "NewsArticle", "BlogPosting"]);
  const directories = [".", "calculator", "card-reviews", "recap", "tools", "updates"];
  let items = 0;
  for (const directory of directories) {
    for (const file of readdirSync(join(root, directory)).filter(name => name.endsWith(".html"))) {
      const html = readFileSync(join(root, directory, file), "utf8");
      for (const [, json] of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
        JSON.parse(json, (_, node) => {
          if (node && [node["@type"]].flat().some(type => types.has(type))) {
            items++;
            for (const key of ["dateCreated", "datePublished", "dateModified"]) {
              if (!(key in node)) continue;
              const value = node[key];
              const label = directory + "/" + file + " " + key;
              assert.match(value, /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/, label);
              assert.ok(Number.isFinite(Date.parse(value)), label);
              const day = value.slice(0, 10);
              assert.equal(new Date(day + "T00:00:00Z").toISOString().slice(0, 10), day, label);
            }
          }
          return node;
        });
      }
    }
  }
  assert.ok(items > 0, "expected published profile or article schema");
});
