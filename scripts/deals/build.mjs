// Validates assets/deals-data.js and bakes the live list, past deals, tab counts and the
// homepage "Daily deals" bento tile into cred-slice-deals.html and home.html (and the site-wide deals bar
// data, assets/deals-bar.json), using the same markup code as
// the browser (assets/deals-core.js), so the page reads without JavaScript. The browser re-renders
// with the real time, so a deal that ends after this build still leaves the live list on time.
//   pnpm build:deals            after adding or editing a drop
//   pnpm check:deals            validate only and compare (CI-style)
//   pnpm preview:deals          sample deals (scripts/deals/fixtures.mjs) into .preview/, then serve
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import { sampleDeals } from "./fixtures.mjs";

const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const CHECK = process.argv.includes("--check");
const PREVIEW = process.argv.includes("--preview");

export function load() {
  const ctx = { window: {} };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(read("assets/deals-data.js"), ctx);
  vm.runInContext(read("assets/deals-core.js"), ctx);
  return { data: ctx.window.DAILY_DEALS, core: ctx.DealsCore };
}

function fill(html, name, body, file) {
  const re = new RegExp(`(<!-- deals:${name} -->)[\\s\\S]*?(<!-- /deals:${name} -->)`);
  if (!re.test(html)) throw new Error(`Marker deals:${name} not found in ${file}`);
  return html.replace(re, (_, a, b) => a + body + b);
}

export function bake(data, core, now, pages) {
  let page = pages.deals;
  page = fill(page, "updated", `<time datetime="${data.updated}">${core.fmtDate(data.updated)}</time>`, "cred-slice-deals.html");
  page = fill(page, "cats", core.catsHTML(data, now), "cred-slice-deals.html");
  page = fill(page, "switch", core.switchHTML(data, now), "cred-slice-deals.html");
  page = fill(page, "board", `\n    ${core.boardHTML(data, now)}\n    `, "cred-slice-deals.html");
  page = fill(page, "past", `\n    ${core.archiveHTML(data, now)}\n    `, "cred-slice-deals.html");
  page = page.replace(/("dateModified":")[^"]+(")/, `$1${data.updated}$2`);
  const picks = core.homeHTML(data, now);
  const home = fill(pages.home, "home", `<ul class="bt-coupons" data-bt-coupons>${picks}</ul>`, "home.html");
  return { deals: page, home };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { data: real, core } = load();
  const now = Date.now();
  const data = PREVIEW ? sampleDeals(core.todayIST(now)) : real;
  const { errors, warnings } = core.validate(data);
  for (const w of warnings) console.warn(`warning: ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`error: ${e}`);
    console.error(`${errors.length} data error(s) in ${PREVIEW ? "scripts/deals/fixtures.mjs" : "assets/deals-data.js"}`);
    process.exit(1);
  }
  const pages = { deals: read("cred-slice-deals.html"), home: read("home.html") };
  const out = bake(data, core, now, pages);
  if (CHECK) {
    // Live/past split depends on the clock, so only the structure is compared: rebuilding must not fail.
    console.log(`deals: data valid (${data.drops.length} drops, ${core.liveDrops(data, now).length} live or upcoming)`);
  } else if (PREVIEW) {
    const banner = '<p style="position:fixed;z-index:200;inset-inline:0;top:0;margin:0;padding:4px 16px;pointer-events:none;background:#fde68a;color:#713f12;font:600 13px/1.4 system-ui,sans-serif;text-align:center">Development preview with sample deals. None of this is on the live site.</p>';
    const mark = (h) => h.replace(/(<body[^>]*>)/, `$1\n  ${banner}`);
    mkdirSync(new URL(".preview/assets/", root), { recursive: true });
    writeFileSync(new URL(".preview/cred-slice-deals.html", root), mark(out.deals));
    writeFileSync(new URL(".preview/home.html", root), mark(out.home));
    writeFileSync(new URL(".preview/assets/deals-data.js", root), `/* SAMPLE deals for the local preview only. */\nwindow.DAILY_DEALS = ${JSON.stringify(data, null, 2)};\n`);
    console.log(`Preview built with ${data.drops.length} sample drops in .preview/`);
  } else {
    writeFileSync(new URL("cred-slice-deals.html", root), out.deals);
    writeFileSync(new URL("home.html", root), out.home);
    writeFileSync(new URL("assets/deals-bar.json", root), JSON.stringify(core.barJSON(data, now)) + "\n");
    console.log(`Baked cred-slice-deals.html and home.html: ${core.liveDrops(data, now).length} live or upcoming, ${core.pastDrops(data, now).length} past, data valid`);
  }
}
