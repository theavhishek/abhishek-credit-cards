// Builds the Transaction charges tool from its data:
//   data/transaction-charges/transaction-charges.json   research dataset (rules, sources, test cases)
//   data/transaction-charges/site-config.json           what the site shows (live categories, names, logos, public notes)
// Writes assets/tx-charges-data.js (window.TX_CHARGES) and bakes the comparison
// tables into tools/transaction-charges.html, so the page reads fine without JS.
// Run: pnpm build:charges   (add --check to only compare)
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Tx = require("../../assets/tx-charges-core.js");
const root = new URL("../../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const check = process.argv.includes("--check");

const data = JSON.parse(read("data/transaction-charges/transaction-charges.json"));
const config = JSON.parse(read("data/transaction-charges/site-config.json"));

/* ---------- Validate ---------- */
const problems = [];
const ids = new Set();
const OPS = new Set(["gt", "gte", "all", null]);
const STATUSES = new Set(["verified", "explicit_no_fee", "partial_basis", "no_separate_fee_listed", "future_pending_confirmation", "cap_conflict", "requires_credit_limit"]);
const issuerNames = new Set(config.issuers.map((i) => i.issuer));
for (const r of data.rules) {
  if (ids.has(r.id)) problems.push(`${r.id}: duplicate id`);
  ids.add(r.id);
  if (!STATUSES.has(r.status)) problems.push(`${r.id}: unknown status ${r.status}`);
  if (!OPS.has(r.trigger_operator ?? null)) problems.push(`${r.id}: unknown trigger_operator ${r.trigger_operator}`);
  if (!issuerNames.has(r.issuer)) problems.push(`${r.id}: issuer "${r.issuer}" missing from site-config issuers`);
  if (!config.categories[r.category]) problems.push(`${r.id}: category "${r.category}" missing from site-config categories`);
  for (const s of r.sources || []) if (!data.sources[s]) problems.push(`${r.id}: unknown source ${s}`);
  if (r.status === "explicit_no_fee" && r.rate_pct !== 0) problems.push(`${r.id}: explicit_no_fee needs rate_pct 0`);
  if (r.status === "verified" && r.fee_basis !== "fixed_transaction" && r.rate_pct == null) problems.push(`${r.id}: verified rule without a rate`);
  if (r.effective_from && !/^\d{4}-\d{2}-\d{2}$/.test(r.effective_from)) problems.push(`${r.id}: bad effective_from`);
}
for (const id of Object.keys(config.rule_overrides)) if (!id.startsWith("_") && !ids.has(id)) problems.push(`site-config rule_overrides: unknown rule ${id}`);
for (const id of Object.keys(config.public_notes)) if (!ids.has(id)) problems.push(`site-config public_notes: unknown rule ${id}`);

/* ---------- Compile ---------- */
const alias = (name) => config.card_aliases[name] || name.replace(/\s*\([^)]*\)\s*$/, "").trim();
const launch = new Set(config.launch_categories);
const KEEP = ["id", "issuer", "card_scope", "category", "status", "rate_pct", "gst_pct", "period", "trigger_operator", "threshold_inr", "fee_basis", "minimum_fee_inr", "maximum_fee_inr", "maximum_fee_scope", "fixed_fee_inr", "mccs", "effective_from", "last_verified", "sources", "calculator_enabled", "conditions", "condition_join", "calculator_requirements"];
const rules = {};
for (const r of data.rules) {
  if (!launch.has(r.category)) continue;
  const o = {};
  for (const k of KEEP) if (r[k] !== undefined && r[k] !== null && !(Array.isArray(r[k]) && !r[k].length)) o[k] = r[k];
  const ov = config.rule_overrides[r.id] || {};
  o.eligible_cards = [...new Set([...(r.eligible_cards || []), ...(ov.eligible_cards || [])].map(alias))];
  o.excluded_cards = [...new Set([...(r.excluded_cards || []), ...(ov.excluded_cards || [])].map(alias))];
  if (config.public_notes[r.id]) o.note = config.public_notes[r.id];
  rules[r.id] = o;
}

const today = data.as_of;
const issuers = config.issuers.map((i) => {
  const mine = Object.values(rules).filter((r) => r.issuer === i.issuer);
  const cards = new Set();
  for (const r of mine) for (const c of [...r.eligible_cards, ...r.excluded_cards]) cards.add(c);
  // At most one bank-wide rule per category, or the picker can't choose.
  for (const cat of launch) {
    const general = mine.filter((r) => r.category === cat && !r.eligible_cards.length && r.status !== "future_pending_confirmation" && !(r.effective_from > today));
    if (general.length > 1) problems.push(`${i.issuer} ${cat}: ${general.length} bank-wide rules (${general.map((r) => r.id).join(", ")}); give one eligible_cards in site-config`);
  }
  return { ...i, cards: [...cards].sort((a, b) => a.localeCompare(b, "en")) };
});

const usedSources = new Set(Object.values(rules).flatMap((r) => r.sources || []));
const sources = {};
for (const k of usedSources) {
  const s = data.sources[k];
  sources[k] = { title: s.title, url: s.url, section: s.section, checked_on: s.checked_on, third_party: s.owner === "third_party", retrieved: s.access !== "not_retrieved" };
}

const platform = (data.platform_rules || []).map((p) => {
  const n = config.platform_notes[p.platform];
  return n ? { platform: p.platform, issuer: n.issuer, category: n.category, text: n.text, rate_pct: p.rate_pct, source: p.source } : null;
}).filter(Boolean);
for (const p of platform) if (p.source && data.sources[p.source]) {
  const s = data.sources[p.source];
  sources[p.source] = { title: s.title, url: s.url, section: s.section, checked_on: s.checked_on, third_party: s.owner === "third_party", retrieved: s.access !== "not_retrieved" };
}

const categories = {};
for (const c of config.launch_categories) categories[c] = config.categories[c];

const compiled = { asOf: data.as_of, gst: data.default_gst_pct, categories, issuers, rules, sources, platform };

/* ---------- Validation cases from the dataset ---------- */
for (const v of data.validation_cases) {
  const r = data.rules.find((x) => x.id === v.rule_id);
  const res = Tx.compute(r, { amount: v.input_amount_inr, prior: 0, today });
  const got = res.total == null ? null : res.total;
  if (got !== v.expected_fee_incl_gst_inr) problems.push(`validation ${v.rule_id} @ ₹${v.input_amount_inr}: expected ${v.expected_fee_incl_gst_inr}, got ${got} (${res.kind})`);
}

if (problems.length) {
  console.error("Transaction charges data has problems:\n - " + problems.join("\n - "));
  process.exit(1);
}

/* ---------- Bake the tables ---------- */
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const order = new Map(config.issuers.map((i, n) => [i.issuer, n]));
const issuerBy = new Map(issuers.map((i) => [i.issuer, i]));
const STATUS = {
  verified: ["Verified", "is-ok"],
  explicit_no_fee: ["No fee", "is-ok"],
  partial_basis: ["Partly clear", "is-warn"],
  no_separate_fee_listed: ["Not listed", ""],
  cap_conflict: ["Sources disagree", "is-warn"],
  future_pending_confirmation: ["Upcoming", ""],
  requires_credit_limit: ["Depends on limit", ""]
};
const sourceLabel = (s) => {
  const t = s.title;
  if (/key fact|KFS/i.test(t)) return "KFS";
  if (/MITC/.test(t)) return "MITC";
  if (/agreement/i.test(t)) return "Agreement";
  if (/FAQ/i.test(t)) return "FAQ";
  if (/fee table|schedule of charges|fees and charges/i.test(t)) return "Fee table";
  if (/notice|revision|communication/i.test(t)) return "Notice";
  return "Source";
};
export const DEFAULT_AMOUNT = 10000;

function feeCell(r, amount) {
  const res = Tx.compute(r, { amount, prior: 0, today });
  if (res.kind === "fee") return `<span class="tx-fee">${Tx.inr(res.total)}</span>`;
  if (res.kind === "free" || res.kind === "exempt") return `<span class="tx-fee is-zero">₹0</span>`;
  return `<span class="tx-fee is-na">${esc(Tx.REASONS[res.kind])}</span>`;
}

function cardsCell(r, iss) {
  if (r.eligible_cards.length) {
    const names = r.eligible_cards;
    if (names.length > 4) return `${esc(names.slice(0, 3).join(", "))} <span class="tx-more">+${names.length - 3} more</span>`;
    return esc(names.join(", "));
  }
  return esc(iss.table_label || iss.general_label);
}

const cell = (label, text) => text && text !== "—" ? `<td data-label="${label}">${esc(text)}</td>` : `<td data-label="${label}" class="is-empty">—</td>`;

function tableHTML(cat) {
  const list = Object.values(rules)
    .filter((r) => r.category === cat)
    .sort((a, b) => order.get(a.issuer) - order.get(b.issuer) || a.eligible_cards.length - b.eligible_cards.length || a.id.localeCompare(b.id));
  const rows = list.map((r) => {
    const iss = issuerBy.get(r.issuer);
    const [st, cls] = STATUS[r.status] || [r.status, ""];
    const seenLabels = {};
    const srcs = (r.sources || []).map((k) => {
      const s = sources[k];
      if (!s.retrieved) return "";
      let label = sourceLabel(s);
      seenLabels[label] = (seenLabels[label] || 0) + 1;
      if (seenLabels[label] > 1) label += " " + seenLabels[label];
      return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.title)}${s.third_party ? " (third-party copy)" : ""}">${label}${s.third_party ? "*" : ""}</a>`;
    }).filter(Boolean).join(" ");
    const fee = r.status === "explicit_no_fee" ? "No fee" : r.status === "no_separate_fee_listed" ? "Not listed" : Tx.rateText(r);
    return `
          <tr data-rule="${r.id}" data-issuer="${iss.slug}">
            <th scope="row"><span class="tx-bank"><img src="/assets/bank-logos/${esc(iss.logo)}" alt="" width="20" height="20" loading="lazy" decoding="async"><span><b>${esc(iss.name)}</b><small>${cardsCell(r, iss)}</small></span></span></th>
            <td data-label="Fee">${esc(fee)}</td>
            ${cell("When", r.status === "no_separate_fee_listed" ? "" : Tx.whenText(r))}
            ${cell("Charged on", r.status === "no_separate_fee_listed" || r.status === "explicit_no_fee" ? "" : Tx.basisText(r))}
            ${cell("Min / cap", Tx.capText(r))}
            <td data-label="Fee + GST" class="tx-feecell">${feeCell(r, DEFAULT_AMOUNT)}</td>
            <td data-label="Status"><span class="ce-badge ${cls}">${st}</span></td>
            <td data-label="Source" class="tx-src">${srcs || "—"}</td>
          </tr>`;
  }).join("");
  return `
        <table class="ce-table tx-table">
          <caption>${esc(config.categories[cat].label)} charges, ${list.length} rules. Rates exclude 18% GST; the fee column adds it. * third-party copy of a bank document.</caption>
          <thead>
            <tr><th scope="col">Bank and cards</th><th scope="col">Fee</th><th scope="col">When</th><th scope="col">Charged on</th><th scope="col">Min / cap</th><th scope="col" class="tx-feehead">On <span data-tx-amount>${Tx.inr(DEFAULT_AMOUNT)}</span></th><th scope="col">Status</th><th scope="col">Source</th></tr>
          </thead>
          <tbody>${rows}
          </tbody>
        </table>
        `;
}

const page = "tools/transaction-charges.html";
let html = read(page);
const fill = (name, body) => {
  const re = new RegExp(`(<!-- tx:${name} -->)[\\s\\S]*?(<!-- /tx:${name} -->)`);
  if (!re.test(html)) throw new Error(`Marker tx:${name} not found in ${page}`);
  html = html.replace(re, (_, a, b) => a + body + b);
};
for (const cat of config.launch_categories) fill(`table:${cat}`, tableHTML(cat));
fill("picker", "\n" + issuers.map((i, n) => `            <label class="tx-pick"><input type="radio" name="bank" value="${i.slug}"${n === 0 ? " checked" : ""}><span class="tx-logo" aria-hidden="true"><img src="/assets/bank-logos/${esc(i.logo)}" alt="" width="24" height="24" decoding="async"></span><span class="tx-pick-name">${esc(i.name)}</span></label>`).join("\n") + "\n            ");

const js = `/* Generated by scripts/tx-charges/build.mjs from data/transaction-charges/*.json. Do not edit by hand: run pnpm build:charges. */\nwindow.TX_CHARGES = ${JSON.stringify(compiled)};\n`;

const outputs = [["assets/tx-charges-data.js", js], [page, html]];
if (check) {
  const stale = outputs.filter(([p, body]) => { try { return read(p) !== body; } catch { return true; } }).map(([p]) => p);
  if (stale.length) { console.error(`Out of date: ${stale.join(", ")}. Run pnpm build:charges`); process.exit(1); }
  console.log("Transaction charges files are up to date");
} else {
  for (const [p, body] of outputs) writeFileSync(new URL(p, root), body);
  console.log(`Built ${Object.keys(rules).length} rules (${config.launch_categories.join(", ")}) from ${issuers.length} banks; ${data.validation_cases.length} dataset checks passed`);
}
