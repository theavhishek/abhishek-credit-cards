// Sitemap <lastmod> from each page's own date, so the two can't drift.
//
// A page's date is the newest "dateModified" in its JSON-LD, which must match
// the date the page shows (review byline, "Updated" line, "checked on" stamp).
// Hub pages with no date of their own take the newest date of what they list:
//   /card-reviews  newest review
//   /              newest date of any page in the sitemap
// The /updates and /recap entries (between the updates markers) are written by
// scripts/updates/build.mjs and left alone here.
//
//   node scripts/sitemap/build.mjs           rewrite lastmod values
//   node scripts/sitemap/build.mjs --check   fail if any lastmod is out of date
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const CHECK = process.argv.includes("--check");
const FILES = { "/": "home.html", "/bank-support": "support.html" };
const HUBS = {
  "/card-reviews": (loc) => loc.startsWith("https://avhishek.in/card-reviews/"),
  "/bank-accounts": (loc) => loc.startsWith("https://avhishek.in/bank-accounts/"),
};

function fileFor(loc) {
  const path = new URL(loc).pathname.replace(/\/$/, "") || "/";
  const file = FILES[path] || path.slice(1) + ".html";
  return existsSync(join(ROOT, file)) ? file : null;
}

export function pageDate(html) {
  const dates = [...html.matchAll(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]);
  return dates.sort().pop() || null;
}

function sync(sitemapFile, { hubs = HUBS, home = "/" } = {}) {
  const xml = readFileSync(join(ROOT, sitemapFile), "utf8");
  const [startMark, endMark] = ["<!-- updates:start -->", "<!-- updates:end -->"];
  const s = xml.indexOf(startMark), e = xml.indexOf(endMark);
  const inUpdates = (i) => s !== -1 && i > s && i < e;
  const re = /<loc>([^<]+)<\/loc>\s*<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g;
  const entries = [...xml.matchAll(re)].map((m) => ({ loc: m[1], lastmod: m[2], index: m.index, managed: !inUpdates(m.index) }));
  const problems = [];
  for (const en of entries) {
    if (!en.managed) continue;
    const file = fileFor(en.loc);
    if (!file) { problems.push(`${en.loc}: no page file found`); continue; }
    en.date = pageDate(readFileSync(join(ROOT, file), "utf8"));
  }
  for (const [hub, member] of Object.entries(hubs)) {
    const en = entries.find((x) => new URL(x.loc).pathname === hub);
    const kids = entries.filter((x) => member(x.loc)).map((x) => x.date || x.lastmod).sort();
    if (en && kids.length) en.date = [en.date, kids.pop()].filter(Boolean).sort().pop();
  }
  const homeEntry = entries.find((x) => new URL(x.loc).pathname === home && x.managed);
  if (homeEntry) homeEntry.date = entries.filter((x) => x !== homeEntry).map((x) => x.date || x.lastmod).sort().pop();
  let out = xml, changed = [];
  for (const en of entries.filter((x) => x.managed).reverse()) {
    if (!en.date) { problems.push(`${en.loc}: page has no dateModified in its JSON-LD`); continue; }
    if (en.date === en.lastmod) continue;
    changed.push(`${en.loc}: ${en.lastmod} -> ${en.date}`);
    const seg = out.slice(en.index).replace(`<lastmod>${en.lastmod}</lastmod>`, `<lastmod>${en.date}</lastmod>`);
    out = out.slice(0, en.index) + seg;
  }
  return { out, changed: changed.reverse(), problems };
}

let failed = false;
for (const [file, opts] of [["sitemap.xml", {}], ["cards-sitemap.xml", { hubs: {}, home: "/__none__" }]]) {
  const { out, changed, problems } = sync(file, opts);
  problems.forEach((p) => console.warn(`! ${file} ${p}`));
  if (CHECK) {
    if (changed.length) { failed = true; changed.forEach((c) => console.error(`✗ ${file} ${c}`)); }
  } else if (changed.length) {
    writeFileSync(join(ROOT, file), out);
    changed.forEach((c) => console.log(`  ${file} ${c}`));
  }
}
if (failed) { console.error("Sitemap lastmod is out of date. Run: pnpm build:sitemap"); process.exit(1); }
console.log(CHECK ? "✓ Sitemap lastmod matches every page's own date." : "✓ Sitemap lastmod synced.");
