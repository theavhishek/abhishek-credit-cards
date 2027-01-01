// Bakes the Axis transfer ratio tables into calculator/axis-transfer-ratios.html from
// assets/axis-transfer-data.js, so the page reads fine without JavaScript.
//   node scripts/axis-transfer/build.mjs          write the page
//   node scripts/axis-transfer/build.mjs --check  fail if the page is out of date
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PAGE = "calculator/axis-transfer-ratios.html";

export function loadData() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/axis-transfer-data.js"), "utf8"), ctx);
  return JSON.parse(JSON.stringify(ctx.window.AXIS_TRANSFER));
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const inr = (n) => new Intl.NumberFormat("en-IN").format(n);
const sp = (r) => r;

function picker(d) {
  return d.cards.map((c) => `
            <label class="at-pick"><input type="radio" name="atCard" value="${c.key}"${c.key === "mb" ? " checked" : ""}><span class="at-pick-name">${esc(c.name)}</span><span class="at-pick-cur">${c.cur === "er" ? "Reward Points" : "EDGE Miles"}${c.revised ? '<i class="at-pick-cut">Cut 1 Jan</i>' : ""}</span></label>`).join("") + "\n            ";
}

function options(d) {
  const grp = (g, label) => `
              <optgroup label="${label}">${d.partners.filter((p) => p.group === g).map((p) => `
                <option value="${p.id}"${p.id === "airindia" ? " selected" : ""}>${esc(p.name)}</option>`).join("")}
              </optgroup>`;
  return grp("A", "Group A: airlines and hotels") + grp("B", "Group B: airlines and hotels") + "\n              ";
}

function logo(p, size) {
  return p.logo
    ? `<img class="at-logo" src="${p.logo}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async">`
    : `<span class="at-logo at-mono" data-group="${p.group}" aria-hidden="true">${esc(monogram(p.name))}</span>`;
}

export function monogram(name) {
  const w = name.replace(/^The /, "").replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)).toUpperCase();
}

// Partners A to Z with their logos, cards in the same order as the picker.
// Each column says whether that card earns points or miles.
function table(d) {
  const head = `
          <colgroup><col class="at-col-partner">${d.cards.map(() => "<col>").join("")}</colgroup>
          <thead>
            <tr><th scope="col">Partner</th>${d.cards.map((c) => `<th scope="col" data-col="${c.key}"${c.revised ? ' class="is-revised"' : ""}><span>${esc(c.name)}</span><small>${c.cur === "er" ? "Points" : "Miles"}</small></th>`).join("")}</tr>
          </thead>`;
  const body = `
          <tbody>${d.partners.map((p) => `
            <tr data-partner="${p.id}">
              <th scope="row"><span class="at-prow">${logo(p, 28)}<span><span class="at-p">${esc(p.name)}</span><small>${esc(p.of)} · Group ${p.group}</small></span></span></th>${d.cards.map((c) => {
                const r = p.r[c.key];
                const was = p.was && p.was[c.key];
                const up = was && ratio(r) > ratio(was);
                return was
                  ? `<td data-col="${c.key}" class="is-changed ${up ? "is-up" : "is-down"}"><b>${sp(r)}</b><small>was ${sp(was)}</small></td>`
                  : `<td data-col="${c.key}">${sp(r)}</td>`;
              }).join("")}
            </tr>`).join("")}
          </tbody>`;
  return `
        <table class="ce-table at-table">
          <caption>Ratios from 1 January 2027, from Axis Bank’s Travel EDGE terms. 5:2 means 5 EDGE Reward Points (or EDGE Miles) give 2 partner miles or points. Where Axis cut a ratio on 1 January 2027, the cell is red and shows the old one under it.</caption>${head}${body}
        </table>
        `;
}

function ratio(r) { const [a, b] = r.split(":").map(Number); return b / a; }

function limits(d) {
  const lk = (n) => (n >= 100000 ? `${inr(n / 100000)} lakh` : inr(n));
  return `
        <table class="ce-table at-limits">
          <caption>Per customer ID, each calendar year (1 January to 31 December). Group A and Group B limits add up to the total.</caption>
          <thead><tr><th scope="col">Card</th><th scope="col">Group A</th><th scope="col">Group B</th><th scope="col">Total a year</th></tr></thead>
          <tbody>${d.cards.map((c) => {
            const cell = (i) => (c.capWas ? `<s aria-label="was ${lk(c.capWas[i])}">${lk(c.capWas[i])}</s> <b>${lk(c.cap[i])}</b>` : lk(c.cap[i]));
            return `
            <tr${c.capWas ? ' class="is-changed"' : ""}><th scope="row">${esc(c.long)}<small>${c.cur === "er" ? "EDGE Reward Points" : "EDGE Miles"}</small></th><td>${cell(1)}</td><td>${cell(2)}</td><td>${cell(0)}</td></tr>`;
          }).join("")}
          </tbody>
        </table>
        `;
}

function inject(html, name, content) {
  const re = new RegExp(`(<!-- at:${name} -->)[\\s\\S]*?(<!-- /at:${name} -->)`);
  if (!re.test(html)) throw new Error(`${PAGE}: missing <!-- at:${name} --> markers`);
  return html.replace(re, (_, a, b) => a + content + b);
}

export function build(html, d = loadData()) {
  let out = html;
  out = inject(out, "picker", picker(d));
  out = inject(out, "options", options(d));
  out = inject(out, "table", table(d));
  out = inject(out, "limits", limits(d));
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = path.join(ROOT, PAGE);
  const html = fs.readFileSync(file, "utf8");
  const next = build(html);
  if (process.argv.includes("--check")) {
    if (next !== html) { console.error(`${PAGE} is out of date: run pnpm build:axis-transfer`); process.exit(1); }
    console.log(`${PAGE} is up to date`);
  } else {
    fs.writeFileSync(file, next);
    console.log(`Wrote ${PAGE}`);
  }
}
