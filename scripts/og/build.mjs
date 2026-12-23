#!/usr/bin/env node
// Renders the 1200×630 link-preview (Open Graph) images that WhatsApp, X,
// Telegram, LinkedIn and others show when a link to the site is shared.
//
//   pnpm build:og           render the images whose inputs changed
//   pnpm build:og --force   render every image again
//   pnpm check:og           fail if an image is missing or out of date (no browser needed)
//
// Two kinds of image:
//   assets/og/<file>.jpg            fixed pages, configured in scripts/og/pages.mjs
//   assets/og/updates/<slug>.jpg    one per /updates article page, with the short
//                                   headline from scripts/og/updates.mjs (or the
//                                   post's own title when it isn't listed there)
//
// Every image is a studio photo: a card, a bank or company logo, or the site's
// "a." icon standing on a stone plinth, with a short headline beside it. The
// empty studio sets (scripts/og/studio/sets/) are AI-generated backgrounds; the
// card faces are the real ones.
//
// assets/og/manifest.json records a hash of each image's inputs, so the check
// can tell when an image needs rendering again. After rendering update cards,
// run `pnpm build:updates` so the article pages point at them.
//
// Rendering uses Playwright's Chromium. If it isn't installed:
//   pnpm dlx playwright install chromium   (and `pnpm add -D playwright`)
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { loadItems, core, ROOT } from "../updates/lib.mjs";
import { PAGES } from "./pages.mjs";
import { UPDATES } from "./updates.mjs";

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const FORCE = args.includes("--force");

const OG_DIR = path.join(ROOT, "assets/og");
const MANIFEST = path.join(OG_DIR, "manifest.json");
const MAX_BYTES = 300 * 1024; // WhatsApp skips preview images above roughly 300 KB
const WORDMARK = fs.readFileSync(new URL("./studio/wordmark.svg", import.meta.url), "utf8").trim();
const TEMPLATE_VERSION = hash(fs.readFileSync(new URL(import.meta.url)) + WORDMARK);

// The studio sets. z, x, y place the 16:9 photo so the top of the plinth is under
// (STAND.x, STAND.y); "veil" darkens (or lightens) the text side; "accent" colours
// the key figure; "light" is the light falling on whatever stands there.
const STAND = { x: 874, y: 505 };
const SUN = "linear-gradient(118deg,rgba(255,240,210,.34) 0,rgba(255,240,210,.08) 34%,rgba(0,0,0,0) 48%,rgba(0,0,0,.22) 100%)";
const EMBER = "linear-gradient(270deg,rgba(255,40,40,.38) 0,rgba(255,40,40,.05) 40%,rgba(0,0,0,.25) 100%)";
const SETS = {
  orange: { z: 1.4, x: -320, y: -8, veil: ["255,120,30", 0.55], ink: "#1c0d04", accent: "#fff", dot: "#fff" },
  red: { z: 1.2, x: -210, y: -6, accent: "#ffd9a0", dot: "#fff" },
  black: { z: 1.6, x: -650, y: 0, veil: ["6,3,3", 0.8], accent: "#ff4a4a", dot: "#ff3b3b", light: EMBER, turn: 14 },
  blue: { z: 1.2, x: -225, y: 0, accent: "#ffb02e", dot: "#ffb02e" },
  green: { z: 1.42, x: -430, y: -140, veil: ["6,38,20", 0.6], prop: true }, // a phone already stands here
  purple: { z: 1.4, x: -400, y: -28, veil: ["34,10,58", 0.5], accent: "#ffd166", dot: "#ffd166" },
  teal: { z: 1.2, x: -192, y: -5, veil: ["6,40,36", 0.6], accent: "#ffd27a", dot: "#ffd27a" },
  burgundy: { z: 1.4, x: -380, y: -8, veil: ["52,8,8", 0.55], accent: "#ffcf87", dot: "#ffcf87" },
  graphite: { z: 1.3, x: -278, y: 0, veil: ["16,13,11", 0.5], accent: "#ffb45e", dot: "#fc6e20" },
};
// For posts without a "set" of their own.
const CATEGORY_SET = { devaluation: "black", revaluation: "teal", launch: "purple", cashback: "burgundy", "spend-offer": "blue", announcement: "graphite", banking: "burgundy", recap: "graphite" };

function hash(data) {
  return crypto.createHash("sha256").update(data).digest("hex").slice(0, 16);
}

const fileUrl = (rel) => pathToFileURL(path.join(ROOT, rel)).href;
const esc = core.esc;

// Width and height of a WebP, from its header.
function sizeOf(rel) {
  const b = fs.readFileSync(path.join(ROOT, rel));
  const type = b.toString("latin1", 12, 16);
  if (type === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (type === "VP8L") { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >>> 14) & 0x3fff)]; }
  if (type === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  throw new Error(`${rel} is not a WebP image`);
}

/* ---------- Jobs ---------- */

function updateItems() {
  const { items, errors } = loadItems({ now: Date.now() });
  if (errors.length) {
    console.error(errors.map((e) => `  ✗ ${e}`).join("\n"));
    console.error("\nFix the /updates content first (pnpm build:updates shows the same problems).");
    process.exit(1);
  }
  return items;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dayParts(value) {
  const [y, m, d] = String(value).slice(0, 10).split("-").map(Number);
  return { y, m, d };
}
function shortDate(value) {
  const p = dayParts(value);
  return `${p.d} ${MONTHS[p.m - 1]} ${p.y}`;
}
function dateRange(start, end) {
  if (String(end).toLowerCase() === "ongoing") end = null; // offers with no end date
  if (!start) return end ? `Until ${shortDate(end)}` : "Ongoing offer";
  if (!end) return `From ${shortDate(start)}`;
  const a = dayParts(start);
  const b = dayParts(end);
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  if (a.y === b.y) return `${a.d} ${MONTHS[a.m - 1]} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  return `${shortDate(start)} – ${shortDate(end)}`;
}

// "Devaluation, from 10 Jan 2027", "Cashback deal, 11–20 Oct 2026", "Announcement, 13 Nov 2026"
function updateChip(item) {
  const label = core.categoryLabel(item.category);
  if (item.type === "offer" && item.offer) return `${label}, ${dateRange(item.offer.starts, item.offer.ends).replace(/^(From|Until|Ongoing)/, (w) => w.toLowerCase())}`;
  if (item.effective && item.effective.length) return `${label}, from ${shortDate(item.effective[0].date)}`;
  return `${label}, ${shortDate(item.published)}`;
}

// A card name is a file in studio/cards/, then assets/hero/marquee/; a path is used as it is.
function cardFile(name) {
  if (name.startsWith("/")) return name.slice(1);
  const own = `scripts/og/studio/cards/${name}.webp`;
  return fs.existsSync(path.join(ROOT, own)) ? own : `assets/hero/marquee/${name}.webp`;
}
const logoFile = (logo) => (logo.startsWith("/") ? logo.slice(1) : `assets/bank-logos/${logo}`);
const SITE_ICON = "assets/brand-icon.svg";
// Logos that are app icons already: they fill the tile instead of sitting on white.
const isAppIcon = (file) => file === SITE_ICON || file.startsWith("assets/brands/") || file.endsWith("/slice.webp");

function makeJob(out, d) {
  if (!SETS[d.set]) throw new Error(`${out}: unknown studio set "${d.set}"`);
  const cards = (d.cards || (d.card ? [d.card] : [])).map(cardFile);
  const logo = d.logo ? logoFile(d.logo) : null;
  const tiles = cards.length || SETS[d.set].prop ? [] : d.logos ? d.logos.map(logoFile) : [logo || SITE_ICON];
  const data = { chip: d.chip, title: d.title, sub: d.sub || "", set: d.set, logo, cards, tiles };
  return { out, data, files: [`scripts/og/studio/sets/${d.set}.webp`, logo || SITE_ICON, ...cards, ...tiles] };
}

function updateJob(item) {
  const own = UPDATES[item.slug] || {};
  return makeJob(`updates/${item.slug}.jpg`, {
    chip: updateChip(item),
    title: item.title, // one string wraps by itself
    set: CATEGORY_SET[item.category] || "burgundy",
    logo: item.tile.logo || null,
    ...own,
  });
}

const pageJob = (page) => makeJob(page.file, page);

function jobs() {
  const items = updateItems();
  const list = PAGES.map(pageJob);
  items.filter((i) => i.page && i.tile && i.tile.figure).forEach((i) => list.push(updateJob(i)));
  for (const job of list) {
    const assets = job.files.map((f) => hash(fs.readFileSync(path.join(ROOT, f))));
    job.hash = hash(JSON.stringify([TEMPLATE_VERSION, job.data, assets]));
  }
  return list;
}

/* ---------- Markup ---------- */

const CSS = `
@font-face{font-family:Bricolage;src:url(${fileUrl("assets/bricolage-grotesque-rupee.woff2")}) format("woff2");font-weight:200 800;unicode-range:U+20B9}
@font-face{font-family:Bricolage;src:url(${fileUrl("assets/bricolage-grotesque-vf.woff2")}) format("woff2");font-weight:200 800}
@font-face{font-family:Geist;src:url(${fileUrl("assets/geist-sans-vf-1.9.woff2")}) format("woff2");font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;position:relative;overflow:hidden;background:#000;color:var(--ink);font-family:Geist,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.set{position:absolute;max-width:none}
.veil{position:absolute;inset:0}
.chip{position:absolute;left:64px;top:54px;height:48px;display:flex;align-items:center;gap:14px;font-size:25px;font-weight:600;white-space:nowrap}
.chip span{width:48px;height:48px;border-radius:13px;background:#fff;display:grid;place-items:center}
.chip span img{width:34px;height:34px;object-fit:contain}
.chip > img{width:48px;height:48px;border-radius:11px}
.text{position:absolute;left:62px;top:134px;width:var(--room)}
h1{font:700 98px/.97 Bricolage;letter-spacing:-.04em;white-space:nowrap}
h1.wraps{font-size:76px;line-height:1;white-space:normal;text-wrap:balance}
h1 b{font-weight:700;color:var(--accent)}
.sub{margin:22px 0 0 2px;font-size:31px;line-height:1.3;font-weight:500;white-space:nowrap;opacity:.9}
.wm{position:absolute;left:64px;bottom:54px;height:34px;width:auto}
.shadow{position:absolute;height:46px;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.75),rgba(0,0,0,0))}
.stand{position:absolute;perspective:1500px}
.thing{position:relative;width:100%;height:100%;transform-origin:50% 100%;border-radius:var(--r)}
.thing img.face{display:block;width:100%;height:100%;object-fit:cover;border-radius:var(--r)}
.thing::after{content:"";position:absolute;inset:0;border-radius:var(--r);background:var(--light);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.28)}
.tile{background:#fff;display:grid;place-items:center}
.tile img{width:66%;height:66%;object-fit:contain}
`;

function standing({ inner, cls = "", x, w, h, r, turn, edge, thick, light }) {
  const side = turn < 0 ? 1 : -1; // the edge you can see
  const depth = Array.from({ length: thick }, (_, i) => `${side * (i + 1)}px ${((i + 1) * 0.3).toFixed(1)}px 0 ${edge}`).join(",");
  return `<div class="shadow" style="left:${x - w * 0.62}px;top:${STAND.y - 22}px;width:${w * 1.24}px"></div>
  <div class="stand" style="left:${x - w / 2}px;top:${STAND.y - h}px;width:${w}px;height:${h}px;--r:${r}px;--light:${light}"><div class="thing ${cls}" style="transform:rotateY(${turn}deg);box-shadow:${depth}">${inner}</div></div>`;
}

function subject(d, set) {
  const turn = set.turn || -16;
  const light = set.light || SUN;
  const face = (file, x, scale) => {
    const [iw, ih] = sizeOf(file);
    const w = Math.round((iw / ih > 1.2 ? 420 : iw / ih > 0.9 ? 330 : 272) * scale);
    return standing({ inner: `<img class="face" src="${fileUrl(file)}" alt="">`, x, w, h: Math.round((w * ih) / iw), r: Math.round(15 * scale), turn, edge: "#17110d", thick: 5, light });
  };
  if (d.cards.length === 2) return face(d.cards[1], STAND.x + 122, 0.84) + face(d.cards[0], STAND.x - 112, 0.84);
  if (d.cards.length) return face(d.cards[0], STAND.x, 1);
  const tile = (file, x, w) => {
    const icon = isAppIcon(file);
    return standing({
      inner: `<img ${icon ? 'class="face" ' : ""}src="${fileUrl(file)}" alt="">`, cls: icon ? "" : "tile",
      x, w, h: w, r: Math.round(w * 0.235), turn: turn * 1.4, edge: icon ? "#121014" : "#c9c4bd", thick: 16, light,
    });
  };
  if (d.tiles.length === 2) return tile(d.tiles[1], STAND.x + 104, 188) + tile(d.tiles[0], STAND.x - 98, 188);
  return d.tiles.length ? tile(d.tiles[0], STAND.x, 268) : "";
}

const rich = (line) => esc(line).replace(/\*([^*]+)\*/g, "<b>$1</b>");

function cardHtml(d) {
  const set = SETS[d.set];
  const wide = d.cards.length === 2 || d.tiles.length === 2 || (d.cards.length && sizeOf(d.cards[0])[0] > sizeOf(d.cards[0])[1]);
  const lines = Array.isArray(d.title) ? d.title.map(rich).join("<br>") : rich(d.title);
  const veil = set.veil ? `<div class="veil" style="background:linear-gradient(90deg,rgba(${set.veil[0]},${set.veil[1]}) 0,rgba(${set.veil[0]},${set.veil[1] * 0.75}) 34%,rgba(${set.veil[0]},0) 62%)"></div>` : "";
  return `<body style="--ink:${set.ink || "#fff"};--accent:${set.accent || "inherit"};--room:${wide ? 574 : 650}px">
  <img class="set" src="${fileUrl(`scripts/og/studio/sets/${d.set}.webp`)}" alt="" style="width:${1200 * set.z}px;left:${set.x}px;top:${set.y}px">${veil}
  ${subject(d, set)}
  <div class="chip">${d.logo && !isAppIcon(d.logo) ? `<span><img src="${fileUrl(d.logo)}" alt=""></span>` : `<img src="${fileUrl(d.logo || SITE_ICON)}" alt="">`}${esc(d.chip)}</div>
  <div class="text"><h1${Array.isArray(d.title) ? "" : ' class="wraps"'}>${lines}</h1>${d.sub ? `<p class="sub">${esc(d.sub)}</p>` : ""}</div>
  ${WORDMARK.replace('fill="#fff"', `fill="${set.ink || "#fff"}"`).replace("#fc6e20", set.dot || "#fc6e20")}
</body>`;
}

const documentFor = (job) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${CSS}</style></head>${cardHtml(job.data)}</html>`;

/* ---------- Run ---------- */

const list = jobs();
const manifest = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, "utf8")) : {};
const stale = list.filter((j) => FORCE || manifest[j.out] !== j.hash || !fs.existsSync(path.join(OG_DIR, j.out)));

if (CHECK) {
  if (stale.length) {
    console.error(stale.map((j) => `  ✗ assets/og/${j.out} is missing or out of date`).join("\n"));
    console.error("\nRun pnpm build:og, then pnpm build:updates.");
    process.exit(1);
  }
  console.log(`  ✓ ${list.length} link-preview images are up to date`);
  process.exit(0);
}

if (!stale.length) {
  console.log(`  ✓ ${list.length} link-preview images are up to date`);
  process.exit(0);
}

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  // Fall back to a global install (NODE_PATH), which ESM imports don't search.
  try { ({ chromium } = createRequire(import.meta.url)("playwright")); } catch {}
}
if (!chromium) {
  console.error("  ✗ Playwright isn't installed. Run: pnpm add -D playwright && pnpm dlx playwright install chromium");
  process.exit(1);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "og-"));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
try {
  for (const job of stale) {
    const htmlPath = path.join(tmp, "card.html");
    fs.writeFileSync(htmlPath, documentFor(job));
    await page.goto(pathToFileURL(htmlPath).href);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
      // Shrink the headline until it fits its column and clears the wordmark, then the line below it.
      const text = document.querySelector(".text");
      const h = document.querySelector("h1");
      const sub = document.querySelector(".sub");
      const floor = document.querySelector(".wm").getBoundingClientRect().top - 40;
      const shrink = (el, min, ok) => {
        let size = parseFloat(getComputedStyle(el).fontSize);
        while (!ok() && size > min) el.style.fontSize = `${(size -= 1)}px`;
      };
      shrink(h, 40, () => h.scrollWidth <= text.clientWidth && text.getBoundingClientRect().bottom <= floor);
      if (sub) shrink(sub, 24, () => sub.scrollWidth <= text.clientWidth);
    });
    const out = path.join(OG_DIR, job.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    let quality = 92;
    let buffer = await page.screenshot({ type: "jpeg", quality });
    while (buffer.length > MAX_BYTES && quality > 60) buffer = await page.screenshot({ type: "jpeg", quality: (quality -= 6) });
    fs.writeFileSync(out, buffer);
    manifest[job.out] = job.hash;
    console.log(`  ✓ assets/og/${job.out} (${Math.round(buffer.length / 1024)} KB)`);
  }
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}

const sorted = Object.fromEntries(Object.keys(manifest).filter((k) => list.some((j) => j.out === k)).sort().map((k) => [k, manifest[k]]));
fs.writeFileSync(MANIFEST, JSON.stringify(sorted, null, 2) + "\n");
console.log(`\n  ${stale.length} image${stale.length === 1 ? "" : "s"} rendered. Run pnpm build:updates if any update card changed.`);
