// Content loading for the /updates section: a small frontmatter parser, a
// small Markdown renderer and the validator. No dependencies, so the build
// runs with plain Node.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { CARDS as OFFER_CARDS } from "../offers/cards.mjs";

const require = createRequire(import.meta.url);
export const core = require("../../assets/updates-core.js");

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const CONTENT_DIR = path.join(ROOT, "content/updates");
export const FIXTURE_DIR = path.join(CONTENT_DIR, "_fixtures");

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const RESERVED_SLUGS = new Set(["archive", "feed", "index"]);
const MIN_PAGE_WORDS = 150;

const TOP_KEYS = new Set([
  "type", "title", "seoTitle", "summary", "seoDescription", "category", "published", "updated", "issuer", "merchant", "cards", "tags",
  "confirmation", "sources", "link", "related", "image", "imageAlt", "cta", "readNext", "tile", "page", "archived", "draft", "offer", "section",
  "calculator", "limitChecker", "converter", "compare", "rewardCalc", "valueCalc", "reviews", "offers", "effective",
  "scratch", "video", "socialTitle", "socialDescription", "transferCalc",
]);
const EFFECTIVE_KEYS = new Set(["date", "label"]);
const EFFECTIVE_LABEL_MAX = 70;
const OFFER_KEYS = new Set(["value", "cap", "minSpend", "starts", "ends", "eligibility", "code", "link", "terms", "verified", "checkedAgainst"]);
const SOURCE_KEYS = new Set(["label", "url", "kind"]);
const TILE_KEYS = new Set(["figure", "caption", "logo", "invertOnDark"]);
const CALC_KEYS = new Set(["title", "intro", "gst", "sliders"]);
const SLIDER_KEYS = new Set(["label", "threshold", "rate", "cap", "max", "step", "value", "chargedOn"]);
const CALC_MARKER = "{{calculator}}";
const LIMIT_KEYS = new Set(["title", "intro", "ratio", "min", "max", "step", "value", "cards"]);
const LIMIT_CARD_KEYS = new Set(["name", "minFd", "maxLimit"]);
const LIMIT_MARKER = "{{limit-checker}}";
const CONVERT_KEYS = new Set(["title", "intro", "fromLabel", "toLabel", "min", "max", "step", "value", "note", "rates"]);
const CONVERT_RATE_KEYS = new Set(["name", "from", "to"]);
const CONVERT_MARKER = "{{converter}}";
const OFFERS_MARKER = "{{offers}}";
const TRANSFER_MARKER = "{{transfer-calc}}";
const REWARD_KEYS = new Set(["title", "intro", "taxLabel", "taxMax", "taxValue", "accelLabel", "accelMax", "accelValue", "spendLabel", "spendMax", "spendValue", "step",
  "minSpend", "bonusCap", "totalCap", "voucher", "note", "before", "after", "redemptions"]);
const REWARD_ERA_KEYS = new Set(["label", "taxPoints", "taxPer", "spendPoints", "spendPer", "multiplier", "taxCountsForMin", "milestone", "taxCountsForMilestone", "milestoneText", "milestoneNote"]);
const REWARD_MARKER = "{{rewards}}";
const VALUE_KEYS = new Set(["title", "intro", "note", "per", "pointValue", "gst", "spends", "perks", "fee"]);
const VALUE_SPEND_KEYS = new Set(["label", "points", "max", "step", "value", "fee", "feeLabel"]);
const VALUE_PERK_KEYS = new Set(["label", "each", "max", "value", "unit"]);
const VALUE_MARKER = "{{value}}";
const COMPARE_KEYS = new Set(["title", "beforeLabel", "before", "beforeAmount", "afterLabel", "after", "afterAmount", "note"]);
const COMPARE_MARKER = "{{compare}}";
const SCRATCH_KEYS = new Set(["code", "brand", "logo", "tag", "label", "revealedLabel", "color"]);
const SCRATCH_MARKER = "{{scratch}}";
const VIDEO_KEYS = new Set(["youtube", "title", "poster"]);
const TILE_FIGURE_MAX = 6;
const TILE_CAPTION_MAX = 20;

/* ---------- Frontmatter (a small, strict YAML subset) ---------- */

class ParseError extends Error {}

function scalar(raw) {
  const value = raw.trim();
  if (value === "" || value === "~" || value === "null") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  if (value.startsWith("[")) {
    if (!value.endsWith("]")) throw new ParseError(`List is missing its closing ]: ${value}`);
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    const out = [];
    let cur = "", quote = null;
    for (const ch of inner) {
      if (quote) { if (ch === quote) quote = null; else cur += ch; continue; }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === ",") { out.push(cur.trim()); cur = ""; continue; }
      cur += ch;
    }
    out.push(cur.trim());
    return out.filter((s) => s !== "");
  }
  if ((value.startsWith('"') && value.endsWith('"') && value.length > 1)) {
    return value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, "\\");
  }
  if ((value.startsWith("'") && value.endsWith("'") && value.length > 1)) return value.slice(1, -1).replace(/''/g, "'");
  if (value === "|" || value === ">") throw new ParseError("Multi-line values (| or >) aren't supported; keep the value on one line.");
  return value;
}

function indentOf(line) { return line.length - line.trimStart().length; }

function splitPair(text, lineNo) {
  const m = /^([A-Za-z][A-Za-z0-9_-]*):(?:\s+(.*)|\s*)$/.exec(text);
  if (!m) throw new ParseError(`Line ${lineNo}: expected "key: value", got "${text}"`);
  return [m[1], m[2] ?? ""];
}

export function parseFrontmatter(source) {
  const text = source.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  if (!text.startsWith("---\n")) throw new ParseError("File must start with a --- line.");
  const end = text.indexOf("\n---", 4);
  if (end === -1) throw new ParseError("Frontmatter is missing its closing --- line.");
  const afterEnd = text.indexOf("\n", end + 1);
  const head = text.slice(4, end);
  const body = afterEnd === -1 ? "" : text.slice(afterEnd + 1);
  const lines = head.split("\n").map((raw, i) => ({ raw, no: i + 2 }))
    .filter(({ raw }) => raw.trim() !== "" && !raw.trimStart().startsWith("#"));
  lines.forEach(({ raw, no }) => { if (/^\t| \t/.test(raw)) throw new ParseError(`Line ${no}: use spaces, not tabs.`); });

  let i = 0;
  function parseMap(indent) {
    const out = {};
    while (i < lines.length && indentOf(lines[i].raw) === indent && !lines[i].raw.trimStart().startsWith("- ")) {
      const { raw, no } = lines[i];
      const [key, rest] = splitPair(raw.trim(), no);
      if (Object.prototype.hasOwnProperty.call(out, key)) throw new ParseError(`Line ${no}: "${key}" appears twice.`);
      i++;
      if (rest.trim() === "" && i < lines.length && indentOf(lines[i].raw) > indent) {
        const childIndent = indentOf(lines[i].raw);
        out[key] = lines[i].raw.trimStart().startsWith("- ") ? parseList(childIndent) : parseMap(childIndent);
      } else {
        out[key] = scalar(rest);
      }
    }
    if (i < lines.length && indentOf(lines[i].raw) > indent) throw new ParseError(`Line ${lines[i].no}: unexpected indentation.`);
    return out;
  }
  function parseList(indent) {
    const out = [];
    while (i < lines.length && indentOf(lines[i].raw) === indent && lines[i].raw.trimStart().startsWith("- ")) {
      const { raw, no } = lines[i];
      const itemText = raw.trimStart().slice(2);
      i++;
      if (/^[A-Za-z][A-Za-z0-9_-]*:(\s|$)/.test(itemText)) {
        const [key, rest] = splitPair(itemText.trim(), no);
        const obj = { [key]: scalar(rest) };
        const childIndent = indent + 2;
        if (i < lines.length && indentOf(lines[i].raw) === childIndent) Object.assign(obj, parseMap(childIndent));
        out.push(obj);
      } else {
        out.push(scalar(itemText));
      }
    }
    return out;
  }
  const data = parseMap(0);
  if (i < lines.length) throw new ParseError(`Line ${lines[i].no}: couldn't read "${lines[i].raw.trim()}".`);
  return { data, body };
}

/* ---------- Markdown (paragraphs, ## and ### headings, lists, quotes, tables, links) ---------- */

const esc = core.esc;

export function slugify(text) {
  return String(text).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function safeUrl(url) {
  return /^(https:\/\/|\/(?!\/)|#|mailto:|tel:\+?\d+$)/.test(url) ? url : null;
}

export function inline(text, problems) {
  const codes = [];
  let out = esc(text).replace(/`([^`]+)`/g, (_, code) => { codes.push(`<code>${code}</code>`); return `\u0000${codes.length - 1}\u0000`; });
  // Small inline image, like a card thumbnail in a table: ![alt](/assets/...)
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => {
    if (!src.startsWith("/assets/")) { problems?.push(`Image "${src}" must be a file under /assets/.`); return ""; }
    if (!fs.existsSync(path.join(ROOT, src))) { problems?.push(`Image ${src} doesn't exist.`); return ""; }
    if (!alt.trim()) problems?.push(`Image ${src} needs alt text: ![What it shows](${src}).`);
    // Store download badges keep their official size; both have the same padding so they line up side by side.
    const badges = { "/assets/badges/google-play-badge-en.png": 'class="up-store-badge" width="194" height="75"', "/assets/badges/app-store-badge-en.svg": 'class="up-store-badge" width="175" height="75"' };
    const layout = badges[src] || 'class="up-inline-img"';
    return `<img ${layout} src="${src}" alt="${alt}" loading="lazy" decoding="async">`;
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const raw = href.replace(/&amp;/g, "&");
    if (!safeUrl(raw)) { problems?.push(`Link "${raw}" must start with https://, /, # or tel:.`); return label; }
    const ext = core.isExternal(raw);
    return `<a href="${href}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}${ext ? '<span class="sr-only"> (opens in a new tab)</span>' : ""}</a>`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[\s(])[*_]([^*_\s][^*_]*?)[*_](?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
  return out.replace(/\u0000(\d+)\u0000/g, (_, n) => codes[n]);
}

// A "## Common questions" section whose questions are ### headings becomes
// FAQPage structured data on the article. Answers are the plain text under each
// question, so the visible text and the structured data always match.
export function faqFromBody(body) {
  if (!body) return [];
  const lines = body.split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s+(common questions|questions people ask|faq)\s*$/i.test(l.trim()));
  if (start === -1) return [];
  const out = [];
  let current = null;
  for (const line of lines.slice(start + 1)) {
    if (/^##\s/.test(line)) break;
    const q = /^###\s+(.+?)\s*$/.exec(line);
    if (q) { current = { question: plain(q[1]), answer: [] }; out.push(current); continue; }
    if (current && line.trim()) current.answer.push(plain(line.trim().replace(/^[-*]\s+/, "")));
  }
  return out.filter((f) => f.answer.length).map((f) => ({ question: f.question, answer: f.answer.join(" ") }));
}

function plain(text) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/`([^`]+)`/g, "$1");
}

function bodyFigure(alt, src, caption, problems) {
  if (!src.startsWith("/assets/")) { problems.push(`Image "${src}" must be a file under /assets/.`); return ""; }
  const abs = path.join(ROOT, src);
  if (!fs.existsSync(abs)) { problems.push(`Image ${src} doesn't exist.`); return ""; }
  if (!alt.trim()) problems.push(`Image ${src} needs alt text: ![What it shows](${src}).`);
  let size = null;
  try { size = imageSize(abs); } catch { size = null; }
  if (!size) { problems.push(`Couldn't read the size of ${src}; use a PNG, JPEG or WebP file.`); return ""; }
  const shape = size.height > size.width * 1.15 ? " is-portrait" : size.width > size.height * 2.6 ? " is-strip" : "";
  const cap = caption ? `<figcaption>${inline(caption, problems)}</figcaption>` : "";
  return `<figure class="up-body-figure${shape}"><img src="${src}" alt="${esc(alt)}" width="${size.width}" height="${size.height}" loading="lazy" decoding="async">${cap}</figure>`;
}

function renderXPost([, author, href, handle, id], paragraphs) {
  // X Snowflake IDs store milliseconds since the platform epoch above the lower 22 bits.
  const published = new Date(Number((BigInt(id) >> 22n) + 1288834974657n));
  const date = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric",
    hour: "numeric", minute: "2-digit", hour12: true,
  }).format(published);
  const body = paragraphs.map((part) => '<p>' + esc(part.replaceAll("\n", " ")) + '</p>').join("");
  return '<div class="up-x-embed"><div class="up-x-widget">' +
    '<blockquote class="twitter-tweet up-quote" data-lang="en" data-dnt="true" data-conversation="none" cite="' + href + '">' +
    '<p>' + esc(author) + ' (@' + handle + ') on X</p>' +
    '<a href="' + href + '" target="_blank" rel="noopener noreferrer"><time datetime="' + published.toISOString() + '">' + esc(date) + ' IST</time></a>' +
    '</blockquote></div><details class="up-x-transcript"><summary>Read the full quote</summary>' +
    '<blockquote cite="' + href + '">' + body + '</blockquote></details></div>';
}

export function renderMarkdown(source, problems = []) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const html = [];
  const headings = [];
  let para = [];
  let list = null;
  let quote = [];
  let table = [];
  let lastHeading = "";
  const cells = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  const flushTable = () => {
    if (!table.length) return;
    const rows = table.map(cells);
    table = [];
    if (rows.length < 2 || !rows[1].every((c) => /^:?-{3,}:?$/.test(c))) {
      problems.push("A table needs a header row, then a |---| row, then its rows.");
      return;
    }
    const [head, , ...body] = rows;
    const th = head.map((c) => `<th scope="col">${inline(c, problems)}</th>`).join("");
    const tr = body.map((r) => `<tr>${head.map((_, n) => `<td>${inline(r[n] || "", problems)}</td>`).join("")}</tr>`).join("");
    html.push(`<div class="rv-table-wrap" role="region" aria-label="${esc(lastHeading || "Table")}" tabindex="0"><table class="rv-table"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table></div>`);
  };
  const flushPara = () => { if (para.length) { html.push(`<p>${inline(para.join(" "), problems)}</p>`); para = []; } };
  const flushList = () => { if (list) { html.push(`<${list.tag}>${list.items.map((t) => `<li>${inline(t, problems)}</li>`).join("")}</${list.tag}>`); list = null; } };
  const flushQuote = () => {
    if (!quote.length) return;
    const paragraphs = quote.join("\n").trim().split(/\n{2,}/).filter(Boolean);
    // A quote attributed to an X status starts with a link to its author’s post.
    const xPost = paragraphs.length > 1 && /^\[([^\]\n]+)\]\((https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,20}))\)$/.exec(paragraphs[0]);
    if (xPost) {
      html.push(renderXPost(xPost, paragraphs.slice(1)));
    } else if (paragraphs.length) {
      const body = paragraphs.map((part) => '<p>' + inline(part.replaceAll("\n", " "), problems) + '</p>').join("");
      html.push('<blockquote class="up-quote">' + body + '</blockquote>');
    }
    quote = [];
  };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); flushTable(); };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) { flushAll(); continue; }
    let m;
    if (/^\|/.test(line.trim())) {
      flushPara(); flushList(); flushQuote();
      table.push(line);
      continue;
    }
    flushTable();
    if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) {
      flushAll();
      if (m[1].length === 1) { problems.push("Use ## for headings in the body; the title is the page's only top heading."); continue; }
      if (m[1].length > 3) { problems.push(`Heading "${m[2]}" is too deep; use ## or ###.`); continue; }
      const id = slugify(m[2]);
      lastHeading = m[2].replace(/[*_`]/g, "");
      if (m[1].length === 2) headings.push({ id, text: m[2] });
      html.push(`<h${m[1].length} id="${id}">${inline(m[2], problems)}</h${m[1].length}>`);
    } else if ((m = /^\s*[-*]\s+(.*)$/.exec(line))) {
      flushPara(); flushQuote();
      if (!list || list.tag !== "ul") { flushList(); list = { tag: "ul", items: [] }; }
      list.items.push(m[1]);
    } else if ((m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) {
      flushPara(); flushQuote();
      if (!list || list.tag !== "ol") { flushList(); list = { tag: "ol", items: [] }; }
      list.items.push(m[1]);
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flushPara(); flushList();
      quote.push(m[1]);
    } else if ((m = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/.exec(line.trim()))) {
      // A screenshot or poster on its own line: ![alt](/assets/...) or ![alt](/assets/... "Caption")
      flushAll();
      html.push(bodyFigure(m[1], m[2], m[3], problems));
    } else if (/^!\[/.test(line.trim())) {
      flushAll();
      problems.push(`Couldn't read the image line "${line.trim().slice(0, 60)}"; write it as ![alt](/assets/file.webp "Caption").`);
    } else if (/^<[a-z!/]/i.test(line.trim())) {
      flushAll();
      problems.push(`Raw HTML isn't allowed in the body: "${line.trim().slice(0, 40)}"`);
    } else if (list && /^\s{2,}\S/.test(raw)) {
      list.items[list.items.length - 1] += " " + line.trim();
    } else {
      flushList(); flushQuote();
      para.push(line.trim());
    }
  }
  flushAll();
  return { html: faqAccordion(html).join("\n"), headings };
}

// The "## Common questions" section renders like the card-review FAQs: each
// ### question becomes a native <details> accordion (.rv-faq) with a topic
// icon, and the text under it is the answer. Structured data comes from
// faqFromBody, so the visible answers and the FAQPage data stay the same.
const FAQ_HEADING = /^<h2 id="[^"]*">(common questions|questions people ask|faq)<\/h2>$/i;
const FAQ_ICON_ATTRS = 'class="rv-faq-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const FAQ_ICONS = [
  [/withdraw/i, '<path d="M12 17V3"/><path d="m6 11 6 6 6-6"/><path d="M19 21H5"/>'], // arrow-down-to-line
  [/forex|international|abroad|currency/i, '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'], // globe
  [/interest|repo|savings|\bfd\b|deposit/i, '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>'], // trending-up
  [/limit|\bcap\b|capped|maximum/i, '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>'], // gauge
  [/notif|alert|remind/i, '<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>'], // bell
  [/\bwhen\b|launch|date|deadline|until/i, '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'], // calendar
  [/\bwho\b|eligib/i, '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'], // users
  [/\bcard\b|debit|rupay|visa/i, '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>'], // credit-card
  [/cost|price|fee|charge|pay|₹|gst/i, '<path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.667 0 6.667-10 0-10"/>'], // indian-rupee
  [/membership|premium|what is/i, '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>'], // crown
];
const FAQ_FALLBACK = '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'; // info

export function faqIcon(question) {
  const hit = FAQ_ICONS.find(([re]) => re.test(question));
  return `<svg ${FAQ_ICON_ATTRS}>${hit ? hit[1] : FAQ_FALLBACK}</svg>`;
}

function faqAccordion(blocks) {
  const start = blocks.findIndex((b) => FAQ_HEADING.test(b));
  if (start === -1) return blocks;
  let end = blocks.findIndex((b, n) => n > start && /^<h2[\s>]/.test(b));
  if (end === -1) end = blocks.length;
  const section = blocks.slice(start + 1, end);
  if (!section.some((b) => /^<h3[\s>]/.test(b))) return blocks;
  const out = [];
  const items = [];
  let current = null;
  for (const b of section) {
    const q = /^<h3 id="[^"]*">(.*)<\/h3>$/.exec(b);
    if (q) { current = { q: q[1], body: [] }; items.push(current); continue; }
    if (current) current.body.push(b); else out.push(b);
  }
  const details = items.map((it) => `<details><summary>${faqIcon(it.q.replace(/<[^>]+>/g, ""))}${it.q}</summary>${it.body.join("")}</details>`);
  return [...blocks.slice(0, start + 1), ...out, `<div class="rv-faq">\n${details.join("\n")}\n</div>`, ...blocks.slice(end)];
}

export function wordCount(markdown) {
  const text = markdown.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[#>*_`-]/g, " ");
  return (text.match(/[\p{L}\p{N}₹%][\p{L}\p{N}₹%,.'’]*/gu) || []).length;
}

/* ---------- Image size (for width/height attributes) ---------- */

export function imageSize(file) {
  const buf = fs.readFileSync(file);
  if (buf.slice(0, 8).toString("hex") === "89504e470d0a1a0a") return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP") {
    const chunk = buf.slice(12, 16).toString();
    if (chunk === "VP8X") return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    if (chunk === "VP8 ") return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (chunk === "VP8L") { const b = buf.readUInt32LE(21); return { width: (b & 0x3fff) + 1, height: ((b >> 14) & 0x3fff) + 1 }; }
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let off = 2;
    while (off < buf.length) {
      if (buf[off] !== 0xff) { off++; continue; }
      const marker = buf[off + 1];
      const len = buf.readUInt16BE(off + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: buf.readUInt16BE(off + 7), height: buf.readUInt16BE(off + 5) };
      }
      off += 2 + len;
    }
  }
  return null;
}

/* ---------- Bank links (support and bill-payment pages) ---------- */

export function bankAnchors() {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, "assets/support-data.js"), "utf8"), sandbox);
  const support = new Set(Object.keys(sandbox.window.SUPPORT_CONTACTS || {}).map((name) => `bank-${slugify(name)}`));
  const payHtml = fs.readFileSync(path.join(ROOT, "pay-credit-card-bill.html"), "utf8");
  const pay = new Set([...payHtml.matchAll(/id="(bank-[a-z0-9-]+)"/g)].map((m) => m[1]));
  return { support, pay };
}

/* ---------- Loading and validation ---------- */

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith(".md") && !name.startsWith("_") && name.toLowerCase() !== "readme.md")
    .sort()
    .map((name) => path.join(dir, name));
}

function isHttps(url) { return typeof url === "string" && /^https:\/\/[^\s]+$/.test(url); }

function localFileFor(urlPath) {
  const clean = urlPath.split(/[?#]/)[0];
  const candidates = [clean, `${clean}.html`, path.posix.join(clean, "index.html")];
  if (clean === "/") candidates.push("/home.html");
  if (clean === "/bank-support") candidates.push("/support.html");
  return candidates.map((c) => path.join(ROOT, c)).find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
}

// Fixture files may use {{today}}, {{today+7}} or {{today-3}} so the sample
// offers always cover every status. Never used for real content.
function expandRelativeDates(text, now) {
  return text.replace(/\{\{today([+-]\d+)?\}\}/g, (_, delta) => core.istDayKey(now + (Number(delta) || 0) * 864e5));
}

export function loadItems({ fixtures = false, drafts = false, now = Date.now() } = {}) {
  const files = listFiles(CONTENT_DIR).map((file) => ({ file, fixture: false }));
  if (fixtures) listFiles(FIXTURE_DIR).forEach((file) => files.push({ file, fixture: true }));
  const errors = [];
  const warnings = [];
  const items = [];
  const anchors = bankAnchors();

  for (const { file, fixture } of files) {
    const rel = path.relative(ROOT, file);
    const fail = (msg) => errors.push(`${rel}: ${msg}`);
    const warn = (msg) => warnings.push(`${rel}: ${msg}`);
    let parsed;
    try {
      let text = fs.readFileSync(file, "utf8");
      if (fixture) text = expandRelativeDates(text, now);
      parsed = parseFrontmatter(text);
    } catch (err) {
      fail(err.message);
      continue;
    }
    const d = parsed.data;
    const slug = path.basename(file, ".md");
    const before = errors.length;

    if (!SLUG_RE.test(slug)) fail(`File name "${slug}.md" must be lowercase words joined by hyphens (it becomes the URL).`);
    if (RESERVED_SLUGS.has(slug)) fail(`"${slug}" is reserved; choose another file name.`);
    for (const key of Object.keys(d)) if (!TOP_KEYS.has(key)) fail(`Unknown field "${key}". Check the spelling against docs/publishing-updates.md.`);

    for (const key of ["type", "title", "summary", "category", "published"]) {
      if (d[key] == null || d[key] === "") fail(`"${key}" is required.`);
    }
    if (d.type && !["news", "offer"].includes(d.type)) fail(`"type" must be news or offer.`);
    const cat = core.CATEGORIES[d.category];
    if (d.category && !cat) fail(`Unknown category "${d.category}". Use one of: ${Object.keys(core.CATEGORIES).join(", ")}.`);
    if (cat && d.type && cat.type !== d.type) fail(`Category "${d.category}" is for ${cat.type} items, but type is ${d.type}.`);
    for (const key of ["title", "seoTitle", "summary", "seoDescription", "issuer", "merchant", "imageAlt", "link"]) {
      if (d[key] != null && typeof d[key] !== "string") fail(`"${key}" must be text.`);
    }
    if (typeof d.title === "string" && d.title.length > 110) fail(`"title" is ${d.title.length} characters; keep it under 110.`);
    if (typeof d.summary === "string") {
      if (d.summary.length > 260) fail(`"summary" is ${d.summary.length} characters; keep it under 260.`);
      if (d.summary.length < 40) warn(`"summary" is very short (${d.summary.length} characters).`);
    }
    // Search results cut titles at about 60 characters and descriptions at about 160.
    if (typeof d.seoTitle === "string" && d.seoTitle.length > 65) fail(`"seoTitle" is ${d.seoTitle.length} characters; keep it to 65 or fewer.`);
    if (typeof d.seoDescription === "string" && (d.seoDescription.length > 160 || d.seoDescription.length < 70)) fail(`"seoDescription" is ${d.seoDescription.length} characters; aim for 120 to 160.`);
    for (const key of ["published", "updated"]) {
      if (d[key] != null && !core.isValidDate(d[key])) fail(`"${key}" must look like 2026-10-14 or 2026-10-14 18:30 (IST).`);
    }
    if (core.isValidDate(d.published) && core.toMs(d.published, "start") > now + 864e5) fail(`"published" is in the future.`);
    if (core.isValidDate(d.published) && core.isValidDate(d.updated) && core.toMs(d.updated, "start") < core.toMs(d.published, "start")) {
      fail(`"updated" is earlier than "published".`);
    }
    for (const key of ["cards", "tags", "related", "reviews", "offers"]) {
      if (d[key] != null && (!Array.isArray(d[key]) || d[key].some((v) => typeof v !== "string"))) fail(`"${key}" must be a list, like [one, two].`);
    }
    if (Array.isArray(d.reviews)) for (const rv of d.reviews) {
      if (typeof rv === "string" && !["card-reviews", "bank-accounts"].some((dir) => fs.existsSync(path.join(ROOT, dir, `${rv}.html`)))) fail(`reviews "${rv}" doesn't match a page in card-reviews/ or bank-accounts/.`);
    }
    // Effective dates (devaluations): when each change takes effect, shown on the /updates devaluation calendar.
    let effective = [];
    if (d.effective != null) {
      if (!Array.isArray(d.effective) || !d.effective.length) fail(`"effective" must be a list of { date, label } entries.`);
      else if (d.category !== "devaluation") fail(`"effective" is only for devaluation items.`);
      else for (const [n, entry] of d.effective.entries()) {
        const at = `effective entry ${n + 1}`;
        if (!entry || typeof entry !== "object" || Array.isArray(entry)) { fail(`${at} must have a date and a label.`); continue; }
        for (const key of Object.keys(entry)) if (!EFFECTIVE_KEYS.has(key)) fail(`${at}: unknown key "${key}".`);
        if (typeof entry.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) || !core.isValidDate(entry.date)) fail(`${at}: "date" must look like 2027-01-10.`);
        if (typeof entry.label !== "string" || !entry.label.trim()) fail(`${at}: "label" must say what changes on that day.`);
        else if (entry.label.length > EFFECTIVE_LABEL_MAX) fail(`${at}: "label" is ${entry.label.length} characters; keep it to ${EFFECTIVE_LABEL_MAX} or fewer.`);
        else effective.push({ date: entry.date, label: entry.label.trim() });
      }
      effective.sort((a, b) => a.date.localeCompare(b.date));
    }
    if (d.section != null && d.section !== "tech") fail(`"section" can only be tech (for posts off the card beat), or left out.`);
    for (const key of ["page", "archived", "draft"]) {
      if (d[key] != null && typeof d[key] !== "boolean") fail(`"${key}" must be true or false.`);
    }

    // Sources
    const sources = d.sources == null ? [] : d.sources;
    if (!Array.isArray(sources)) fail(`"sources" must be a list of label/url/kind entries.`);
    else sources.forEach((s, n) => {
      if (!s || typeof s !== "object") { fail(`sources[${n + 1}] must have label, url and kind.`); return; }
      for (const key of Object.keys(s)) if (!SOURCE_KEYS.has(key)) fail(`sources[${n + 1}]: unknown field "${key}".`);
      if (!s.label) fail(`sources[${n + 1}] needs a label.`);
      if (!isHttps(s.url)) fail(`sources[${n + 1}] needs an https:// url.`);
      if (!core.SOURCE_KINDS[s.kind]) fail(`sources[${n + 1}] kind must be official, report or community.`);
    });
    const hasOfficial = Array.isArray(sources) && sources.some((s) => s && s.kind === "official");

    if (d.type === "news") {
      if (!sources.length) fail(`News needs at least one source.`);
      if (!core.CONFIRMATION[d.confirmation]) fail(`"confirmation" must be official, reported or unconfirmed.`);
      if (d.confirmation === "official" && !hasOfficial) fail(`"confirmation: official" needs a source with kind: official.`);
      if (d.offer != null) fail(`News items can't have an "offer" block; use type: offer.`);
    }

    // Offer block
    let offer = null;
    if (d.type === "offer") {
      if (d.confirmation != null) fail(`Offers don't use "confirmation"; the status comes from the offer dates and "verified".`);
      if (!d.offer || typeof d.offer !== "object" || Array.isArray(d.offer)) {
        fail(`Offers need an "offer:" block.`);
      } else {
        offer = { ...d.offer };
        for (const key of Object.keys(offer)) if (!OFFER_KEYS.has(key)) fail(`offer: unknown field "${key}".`);
        for (const key of ["value", "cap", "minSpend", "eligibility", "code"]) {
          if (offer[key] != null && typeof offer[key] !== "string") fail(`offer.${key} must be text.`);
        }
        for (const key of ["starts", "verified"]) {
          if (offer[key] != null && !core.isValidDate(offer[key])) fail(`offer.${key} must look like 2026-10-14 or 2026-10-14 18:30 (IST).`);
        }
        if (offer.ends != null && offer.ends !== "ongoing" && !core.isValidDate(offer.ends)) fail(`offer.ends must be a date, a date and time, or "ongoing".`);
        if (offer.ends == null) warn(`offer.ends is empty, so this offer will show as "Needs verification", never as active.`);
        if (core.isValidDate(offer.starts) && core.isValidDate(offer.ends) && core.toMs(offer.ends, "end") < core.toMs(offer.starts, "start")) {
          fail(`offer.ends is before offer.starts.`);
        }
        if (core.isValidDate(offer.verified) && core.toMs(offer.verified, "start") > now + 864e5) fail(`offer.verified is in the future.`);
        for (const key of ["link", "terms"]) if (offer[key] != null && !isHttps(offer[key])) fail(`offer.${key} must be an https:// link.`);
        if (offer.verified && !offer.terms && !offer.link) fail(`A verified offer needs the official offer.link or offer.terms it was checked against.`);
        if (!sources.length && !offer.link && !offer.terms) fail(`Offers need offer.link, offer.terms or a source.`);
      }
    }

    // Links and image
    if (d.link != null && typeof d.link === "string") {
      if (d.link.startsWith("/")) { if (!localFileFor(d.link)) fail(`"link" points to ${d.link}, which doesn't exist in the repo.`); }
      else if (!isHttps(d.link)) fail(`"link" must be a site path like /card-reviews/hsbc-live-plus or an https:// URL.`);
    }
    // Optional call-to-action button under the byline (e.g. a waitlist or "Notify me" page).
    let cta = null;
    if (d.cta != null) {
      if (typeof d.cta !== "object" || typeof d.cta.label !== "string" || !d.cta.label.trim()) fail(`"cta" needs a label, like "Notify me on slice".`);
      else if (!isHttps(d.cta.url)) fail(`"cta.url" must be an https:// link.`);
      else cta = { label: d.cta.label.trim(), url: d.cta.url };
    }
    // Optional banner under the article image pointing to a newer post (e.g. a teaser -> the full breakdown).
    let readNext = null;
    if (d.readNext != null) {
      if (typeof d.readNext !== "object" || typeof d.readNext.slug !== "string" || !d.readNext.slug.trim()) fail(`"readNext" needs the slug of another update, like slice-s-membership-benefits-price.`);
      else if (d.readNext.label != null && (typeof d.readNext.label !== "string" || !d.readNext.label.trim())) fail(`"readNext.label" must be text, like "New: price and benefits".`);
      else readNext = { slug: d.readNext.slug.trim(), label: (d.readNext.label || "Read the latest").trim() };
    }
    let image = null;
    if (d.image != null) {
      if (typeof d.image !== "string" || !d.image.startsWith("/assets/")) fail(`"image" must be a file under /assets/, like /assets/updates/my-image.webp.`);
      else {
        const abs = path.join(ROOT, d.image);
        if (!fs.existsSync(abs)) fail(`"image" ${d.image} doesn't exist.`);
        else {
          const size = imageSize(abs);
          if (!size) fail(`Couldn't read the size of ${d.image}; use JPEG, PNG or WebP.`);
          else {
            image = { src: d.image, ...size, alt: d.imageAlt || "" };
            // Optional smaller copy for the feed: <name>-thumb.webp next to the image.
            const thumb = d.image.replace(/\.[a-z]+$/i, "-thumb.webp");
            if (thumb !== d.image && fs.existsSync(path.join(ROOT, thumb))) image.thumb = thumb;
          }
        }
        if (!d.imageAlt) fail(`"imageAlt" is required when there's an image (describe what it shows).`);
      }
    }

    // Feed tile: logo, one key figure and a caption, beside the headline in the feed
    let tile = null;
    if (d.tile != null) {
      if (typeof d.tile !== "object" || Array.isArray(d.tile)) fail(`"tile" must be a block with figure, caption and logo.`);
      else {
        tile = { ...d.tile };
        for (const key of Object.keys(tile)) if (!TILE_KEYS.has(key)) fail(`tile: unknown field "${key}".`);
        for (const key of ["figure", "caption", "logo"]) if (tile[key] != null && typeof tile[key] !== "string") fail(`tile.${key} must be text.`);
        if (tile.invertOnDark != null && typeof tile.invertOnDark !== "boolean") fail(`tile.invertOnDark must be true or false.`);
        if (!tile.figure) fail(`tile.figure is required: the one number or date the item is about, like 2.5% or 25 Nov.`);
        else if (tile.figure.length > TILE_FIGURE_MAX) fail(`tile.figure is ${tile.figure.length} characters; keep it to ${TILE_FIGURE_MAX} so it fits the tile.`);
        if (!tile.caption) fail(`tile.caption is required: a few words under the figure, like "extra valueback".`);
        else if (tile.caption.length > TILE_CAPTION_MAX) fail(`tile.caption is ${tile.caption.length} characters; keep it to ${TILE_CAPTION_MAX}.`);
        if (tile.logo != null) {
          if (!tile.logo.startsWith("/assets/")) fail(`tile.logo must be a file under /assets/, like /assets/bank-logos/hdfc.svg.`);
          else if (!fs.existsSync(path.join(ROOT, tile.logo))) fail(`tile.logo ${tile.logo} doesn't exist.`);
        } else if (!d.issuer && !d.merchant) fail(`A tile without tile.logo shows the issuer's name, so set "issuer".`);
      }
    } else warn(`No "tile", so the feed card shows no picture beside the headline.`);

    // Fee calculator: sliders that show a percentage fee charged once an amount passes a threshold
    let calculator = null;
    if (d.calculator != null) {
      const c = d.calculator;
      if (typeof c !== "object" || Array.isArray(c)) fail(`"calculator" must be a block with title and sliders.`);
      else {
        for (const key of Object.keys(c)) if (!CALC_KEYS.has(key)) fail(`calculator: unknown field "${key}".`);
        if (!Array.isArray(c.sliders) || !c.sliders.length) fail(`calculator.sliders needs at least one slider.`);
        else {
          const sliders = c.sliders.map((raw, n) => {
            const at = `calculator.sliders[${n + 1}]`;
            for (const key of Object.keys(raw)) if (!SLIDER_KEYS.has(key)) fail(`${at}: unknown field "${key}".`);
            if (!raw.label || typeof raw.label !== "string") fail(`${at}.label is required.`);
            if (!raw.chargedOn || typeof raw.chargedOn !== "string") fail(`${at}.chargedOn is required: what the fee is a percentage of, like "that payment".`);
            const num = {};
            for (const key of ["threshold", "rate", "cap", "max", "step", "value"]) {
              if (raw[key] == null) continue;
              num[key] = Number(raw[key]);
              if (!Number.isFinite(num[key]) || num[key] < 0) fail(`${at}.${key} must be a number.`);
            }
            for (const key of ["threshold", "rate", "max"]) if (num[key] == null) fail(`${at}.${key} is required.`);
            if (num.max <= num.threshold) fail(`${at}.max must be above the threshold.`);
            const step = num.step || 1000;
            const value = num.value ?? num.threshold;
            if (value > num.max) fail(`${at}.value can't be above max.`);
            return { label: raw.label, chargedOn: raw.chargedOn, threshold: num.threshold, rate: num.rate, cap: num.cap ?? null, max: num.max, step, value };
          });
          if (c.gst != null && typeof c.gst !== "boolean") fail(`calculator.gst must be true or false.`);
          calculator = { title: c.title || "Check your fee", intro: c.intro || "", gst: !!c.gst, sliders };
        }
      }
    }
    if (parsed.body.includes(CALC_MARKER) && d.calculator == null) fail(`The body has ${CALC_MARKER} but there's no "calculator" block.`);

    // Credit limit checker: an FD slider that shows the limit (ratio % of the FD, up to each card's max)
    // and which cards that FD qualifies for.
    let limitChecker = null;
    if (d.limitChecker != null) {
      const c = d.limitChecker;
      if (typeof c !== "object" || Array.isArray(c)) fail(`"limitChecker" must be a block with ratio and cards.`);
      else {
        for (const key of Object.keys(c)) if (!LIMIT_KEYS.has(key)) fail(`limitChecker: unknown field "${key}".`);
        const num = {};
        for (const key of ["ratio", "min", "max", "step", "value"]) {
          if (c[key] == null) continue;
          num[key] = Number(c[key]);
          if (!Number.isFinite(num[key]) || num[key] <= 0) fail(`limitChecker.${key} must be a positive number.`);
        }
        for (const key of ["ratio", "max"]) if (num[key] == null) fail(`limitChecker.${key} is required.`);
        if (num.ratio > 100) fail(`limitChecker.ratio is a percentage of the FD, 100 or less.`);
        const min = num.min ?? 0;
        const value = num.value ?? min;
        if (value < min || value > num.max) fail(`limitChecker.value must be between min and max.`);
        if (!Array.isArray(c.cards) || !c.cards.length) fail(`limitChecker.cards needs at least one card.`);
        else {
          const cards = c.cards.map((raw, n) => {
            const at = `limitChecker.cards[${n + 1}]`;
            for (const key of Object.keys(raw)) if (!LIMIT_CARD_KEYS.has(key)) fail(`${at}: unknown field "${key}".`);
            if (!raw.name || typeof raw.name !== "string") fail(`${at}.name is required.`);
            const minFd = Number(raw.minFd), maxLimit = Number(raw.maxLimit);
            if (!Number.isFinite(minFd) || minFd <= 0) fail(`${at}.minFd must be a number.`);
            if (!Number.isFinite(maxLimit) || maxLimit <= 0) fail(`${at}.maxLimit must be a number.`);
            return { name: raw.name, minFd, maxLimit };
          });
          limitChecker = { title: c.title || "Know your credit limit", intro: c.intro || "", ratio: num.ratio, min, max: num.max, step: num.step || 1000, value, cards };
        }
      }
    }
    if (parsed.body.includes(LIMIT_MARKER) && d.limitChecker == null) fail(`The body has ${LIMIT_MARKER} but there's no "limitChecker" block.`);
    // Points converter: pick a card group, enter points, see the partner points at that group's ratio.
    let converter = null;
    if (d.converter != null) {
      const c = d.converter;
      if (typeof c !== "object" || Array.isArray(c)) fail(`"converter" must be a block with labels and rates.`);
      else {
        for (const key of Object.keys(c)) if (!CONVERT_KEYS.has(key)) fail(`converter: unknown field "${key}".`);
        for (const key of ["fromLabel", "toLabel"]) if (typeof c[key] !== "string" || !c[key].trim()) fail(`converter.${key} is required.`);
        const num = {};
        for (const key of ["min", "max", "step", "value"]) {
          if (c[key] == null) continue;
          num[key] = Number(c[key]);
          if (!Number.isFinite(num[key]) || num[key] <= 0) fail(`converter.${key} must be a positive number.`);
        }
        if (num.max == null) fail(`converter.max is required.`);
        const min = num.min ?? 1;
        const value = num.value ?? min;
        if (num.max != null && (value < min || value > num.max)) fail(`converter.value must be between min and max.`);
        if (!Array.isArray(c.rates) || !c.rates.length) fail(`converter.rates needs at least one rate.`);
        else {
          const rates = c.rates.map((raw, n) => {
            const at = `converter.rates[${n + 1}]`;
            for (const key of Object.keys(raw)) if (!CONVERT_RATE_KEYS.has(key)) fail(`${at}: unknown field "${key}".`);
            if (!raw.name || typeof raw.name !== "string") fail(`${at}.name is required.`);
            const from = Number(raw.from), to = Number(raw.to);
            if (!(from > 0) || !(to > 0)) fail(`${at}.from and .to must be positive numbers.`);
            return { name: raw.name, from, to };
          });
          converter = { title: c.title || "Convert your points", intro: c.intro || "", fromLabel: c.fromLabel, toLabel: c.toLabel,
            min, max: num.max, step: num.step || 100, value, note: c.note || "", rates };
        }
      }
    }
    if (parsed.body.includes(CONVERT_MARKER) && d.converter == null) fail(`The body has ${CONVERT_MARKER} but there's no "converter" block.`);
    // Axis transfer calculator (data from assets/axis-transfer-data.js), placed where the body has {{transfer-calc}}.
    if (d.transferCalc != null && d.transferCalc !== "axis") fail(`"transferCalc" can only be "axis".`);
    if (parsed.body.includes(TRANSFER_MARKER) && d.transferCalc == null) fail(`The body has ${TRANSFER_MARKER} but there's no "transferCalc: axis".`);
    // Before/after bar card (e.g. a milestone that needs more spend), placed where the body has {{compare}}.
    let compare = null;
    if (d.compare != null) {
      const c = d.compare;
      if (typeof c !== "object" || Array.isArray(c)) fail(`"compare" must be a block with before and after.`);
      else {
        for (const k of Object.keys(c)) if (!COMPARE_KEYS.has(k)) fail(`compare has an unknown field "${k}".`);
        for (const k of ["title", "before", "after"]) if (typeof c[k] !== "string" || !c[k].trim()) fail(`compare.${k} is required.`);
        const beforeAmount = Number(c.beforeAmount), afterAmount = Number(c.afterAmount);
        if (!(beforeAmount > 0) || !(afterAmount > 0)) fail(`compare.beforeAmount and compare.afterAmount must be positive numbers (they size the bars).`);
        else {
          const pct = Math.round(Math.abs(afterAmount - beforeAmount) / beforeAmount * 100);
          compare = { title: c.title, beforeLabel: c.beforeLabel || "Before", before: c.before, beforeAmount, afterLabel: c.afterLabel || "After", after: c.after, afterAmount,
            note: c.note || `${pct}% ${afterAmount > beforeAmount ? "more" : "less"}` };
        }
      }
    }
    // Scratch card over a promo code, placed where the body has {{scratch}}.
    let scratch = null;
    if (d.scratch != null) {
      const c = d.scratch;
      if (typeof c !== "object" || Array.isArray(c)) fail(`"scratch" must be a block with a code.`);
      else {
        for (const k of Object.keys(c)) if (!SCRATCH_KEYS.has(k)) fail(`scratch has an unknown field "${k}".`);
        for (const k of ["code", "brand"]) if (typeof c[k] !== "string" || !c[k].trim()) fail(`scratch.${k} is required.`);
        if (c.color != null && !/^#[0-9a-f]{6}$/i.test(String(c.color))) fail(`scratch.color must be a hex colour like #0f8f5b.`);
        if (c.logo != null && (typeof c.logo !== "string" || !c.logo.startsWith("/assets/"))) fail(`scratch.logo must be a path under /assets/.`);
        scratch = { code: c.code, brand: c.brand, logo: c.logo || null, tag: c.tag || "", label: c.label || "Scratch to reveal your code", revealedLabel: c.revealedLabel || "Your code", color: c.color || "#0f8f5b" };
      }
    }
    if (parsed.body.includes(SCRATCH_MARKER) && d.scratch == null) fail(`The body has ${SCRATCH_MARKER} but there's no "scratch" block.`);
    if (d.scratch != null && !parsed.body.includes(SCRATCH_MARKER)) fail(`"scratch" is set but the body has no ${SCRATCH_MARKER} line to place it.`);
    // My YouTube video, click-to-load (assets/yt-facade.js), shown right under the title, above the image.
    let video = null;
    if (d.video != null) {
      const v = d.video;
      if (typeof v !== "object" || Array.isArray(v)) fail(`"video" must be a block with youtube, title and poster.`);
      else {
        for (const k of Object.keys(v)) if (!VIDEO_KEYS.has(k)) fail(`video has an unknown field "${k}".`);
        if (!/^[\w-]{11}$/.test(String(v.youtube || ""))) fail(`video.youtube must be the 11-character video id, like T2XPM7paKJ4.`);
        if (typeof v.title !== "string" || !v.title.trim()) fail(`video.title is required.`);
        if (typeof v.poster !== "string" || !v.poster.startsWith("/assets/")) fail(`video.poster must be an image under /assets/.`);
        else if (!fs.existsSync(path.join(ROOT, v.poster))) fail(`video.poster ${v.poster} doesn't exist.`);
        else {
          const size = imageSize(path.join(ROOT, v.poster));
          if (!size) fail(`Couldn't read the size of ${v.poster}; use JPEG, PNG or WebP.`);
          else video = { youtube: String(v.youtube), title: v.title, poster: v.poster, ...size };
        }
      }
    }
    for (const k of ["socialTitle", "socialDescription"]) if (d[k] != null && (typeof d[k] !== "string" || !d[k].trim())) fail(`"${k}" must be text.`);
    // Rewards calculator: tax and other-spend sliders, points before and after a reward change.
    let rewardCalc = null;
    if (d.rewardCalc != null) {
      const c = d.rewardCalc;
      const at = (k) => `rewardCalc.${k}`;
      if (typeof c !== "object" || Array.isArray(c)) fail(`"rewardCalc" must be a block with before, after and redemptions.`);
      else {
        for (const k of Object.keys(c)) if (!REWARD_KEYS.has(k)) fail(`rewardCalc: unknown field "${k}".`);
        for (const k of ["taxLabel", "accelLabel", "spendLabel"]) if (typeof c[k] !== "string" || !c[k].trim()) fail(`${at(k)} is required.`);
        const n = {};
        for (const k of ["taxMax", "taxValue", "accelMax", "accelValue", "spendMax", "spendValue", "step", "minSpend", "bonusCap", "totalCap", "voucher"]) {
          n[k] = Number(c[k]);
          if (c[k] == null || !Number.isFinite(n[k]) || n[k] < 0) fail(`${at(k)} must be a number.`);
        }
        if (n.taxValue > n.taxMax || n.accelValue > n.accelMax || n.spendValue > n.spendMax) fail(`rewardCalc start values must be within the slider max.`);
        const eras = {};
        for (const name of ["before", "after"]) {
          const e = c[name];
          if (!e || typeof e !== "object" || Array.isArray(e)) { fail(`${at(name)} must be a block.`); continue; }
          for (const k of Object.keys(e)) if (!REWARD_ERA_KEYS.has(k)) fail(`${at(name)}: unknown field "${k}".`);
          if (typeof e.label !== "string" || !e.label.trim()) fail(`${at(name)}.label is required.`);
          const out = { label: e.label };
          // milestoneText: a fixed line in the voucher row instead of the quarterly check.
          for (const k of ["milestoneText", "milestoneNote"]) {
            if (e[k] == null) continue;
            if (typeof e[k] !== "string" || !e[k].trim()) fail(`${at(name)}.${k} must be text.`);
            else out[k] = e[k].trim();
          }
          for (const k of ["taxPoints", "taxPer", "spendPoints", "spendPer", "multiplier", ...(out.milestoneText ? [] : ["milestone"])]) {
            out[k] = Number(e[k]);
            if (!(out[k] > 0)) fail(`${at(name)}.${k} must be a positive number.`);
          }
          for (const k of ["taxCountsForMin", ...(out.milestoneText ? [] : ["taxCountsForMilestone"])]) {
            if (typeof e[k] !== "boolean") fail(`${at(name)}.${k} must be true or false.`);
            out[k] = !!e[k];
          }
          eras[name] = out;
        }
        if (!Array.isArray(c.redemptions) || !c.redemptions.length) fail(`${at("redemptions")} needs at least one option.`);
        const redemptions = (Array.isArray(c.redemptions) ? c.redemptions : []).map((r, i) => {
          const value = Number(r.value);
          if (!r.name || typeof r.name !== "string" || !(value > 0)) fail(`${at("redemptions")}[${i + 1}] needs a name and a positive value.`);
          return { name: r.name, value };
        });
        rewardCalc = { title: c.title || "Check your rewards", intro: c.intro || "", note: c.note || "", taxLabel: c.taxLabel, accelLabel: c.accelLabel, spendLabel: c.spendLabel,
          ...n, step: n.step || 5000, before: eras.before, after: eras.after, redemptions };
      }
    }
    if (parsed.body.includes(REWARD_MARKER) && d.rewardCalc == null) fail(`The body has ${REWARD_MARKER} but there's no "rewardCalc" block.`);
    if (d.rewardCalc != null && !parsed.body.includes(REWARD_MARKER)) fail(`"rewardCalc" is set but the body has no ${REWARD_MARKER} line to place it.`);
    // Yearly value calculator: monthly spend sliders (points per ₹X, optional % fee), perks counted in uses a year, fee waived or charged.
    let valueCalc = null;
    if (d.valueCalc != null) {
      const c = d.valueCalc;
      const at = (k) => `valueCalc.${k}`;
      if (typeof c !== "object" || Array.isArray(c)) fail(`"valueCalc" must be a block with spends.`);
      else {
        for (const k of Object.keys(c)) if (!VALUE_KEYS.has(k)) fail(`valueCalc: unknown field "${k}".`);
        const per = Number(c.per), pointValue = Number(c.pointValue), gst = c.gst == null ? 0 : Number(c.gst);
        if (!(per > 0)) fail(`${at("per")} must be a positive number (₹ per points block).`);
        if (!(pointValue > 0)) fail(`${at("pointValue")} must be a positive number (₹ a point).`);
        if (!Number.isFinite(gst) || gst < 0) fail(`${at("gst")} must be a number.`);
        if (!Array.isArray(c.spends) || !c.spends.length) fail(`${at("spends")} needs at least one slider.`);
        const spends = (Array.isArray(c.spends) ? c.spends : []).map((s, i) => {
          const where = `${at("spends")}[${i + 1}]`;
          for (const k of Object.keys(s)) if (!VALUE_SPEND_KEYS.has(k)) fail(`${where}: unknown field "${k}".`);
          if (typeof s.label !== "string" || !s.label.trim()) fail(`${where}.label is required.`);
          const out = { label: s.label, points: Number(s.points), max: Number(s.max), step: Number(s.step || 1000), value: Number(s.value || 0), fee: s.fee == null ? 0 : Number(s.fee), feeLabel: s.feeLabel || "" };
          if (!Number.isFinite(out.points) || out.points < 0) fail(`${where}.points must be 0 or more.`);
          if (!(out.max > 0) || !(out.step > 0)) fail(`${where}.max and .step must be positive numbers.`);
          if (out.value < 0 || out.value > out.max) fail(`${where}.value must be between 0 and max.`);
          if (!Number.isFinite(out.fee) || out.fee < 0) fail(`${where}.fee must be a percentage.`);
          return out;
        });
        const perks = (Array.isArray(c.perks) ? c.perks : []).map((p, i) => {
          const where = `${at("perks")}[${i + 1}]`;
          for (const k of Object.keys(p)) if (!VALUE_PERK_KEYS.has(k)) fail(`${where}: unknown field "${k}".`);
          if (typeof p.label !== "string" || !p.label.trim()) fail(`${where}.label is required.`);
          const out = { label: p.label, each: Number(p.each), max: Number(p.max), value: Number(p.value || 0), unit: p.unit || "a year" };
          if (!(out.each > 0) || !(out.max > 0)) fail(`${where}.each and .max must be positive numbers.`);
          if (out.value < 0 || out.value > out.max) fail(`${where}.value must be between 0 and max.`);
          return out;
        });
        let fee = null;
        if (c.fee != null) {
          if (typeof c.fee !== "object" || !(Number(c.fee.amount) > 0) || typeof c.fee.label !== "string") fail(`${at("fee")} needs a label and a positive amount.`);
          else fee = { label: c.fee.label, amount: Number(c.fee.amount), waivedLabel: c.fee.waivedLabel || "Fee waived", chargedLabel: c.fee.chargedLabel || "Fee charged" };
        }
        valueCalc = { title: c.title || "Work out a year's value", intro: c.intro || "", note: c.note || "", per, pointValue, gst, spends, perks, fee };
      }
    }
    if (parsed.body.includes(VALUE_MARKER) && d.valueCalc == null) fail(`The body has ${VALUE_MARKER} but there's no "valueCalc" block.`);
    if (d.valueCalc != null && !parsed.body.includes(VALUE_MARKER)) fail(`"valueCalc" is set but the body has no ${VALUE_MARKER} line to place it.`);
    if (parsed.body.includes(COMPARE_MARKER) && d.compare == null) fail(`The body has ${COMPARE_MARKER} but there's no "compare" block.`);
    if (d.compare != null && !parsed.body.includes(COMPARE_MARKER)) fail(`"compare" is set but the body has no ${COMPARE_MARKER} line to place it.`);
    // Affiliate offer banners (names from scripts/offers/cards.mjs), placed where the body has {{offers}}.
    if (Array.isArray(d.offers)) for (const name of d.offers) {
      if (typeof name === "string" && !OFFER_CARDS.some((c) => c.name === name)) fail(`offers "${name}" isn't a card in scripts/offers/cards.mjs.`);
    }
    if (parsed.body.includes(OFFERS_MARKER) && !d.offers?.length) fail(`The body has ${OFFERS_MARKER} but there's no "offers" list.`);
    if (d.offers?.length && !parsed.body.includes(OFFERS_MARKER)) fail(`"offers" is set but the body has no ${OFFERS_MARKER} line to place the banners.`);

    // Body and page
    const bodyProblems = [];
    const body = parsed.body.trim();
    const rendered = body ? renderMarkdown(body, bodyProblems) : { html: "", headings: [] };
    bodyProblems.forEach(fail);
    // The fee calculator's title, intro and slider wording are part of the article's text too.
    const calcText = calculator ? [calculator.title, calculator.intro, ...calculator.sliders.flatMap((sl) => [sl.label, sl.chargedOn])].join(" ") : "";
    const limitText = [limitChecker ? [limitChecker.title, limitChecker.intro].join(" ") : "", compare ? [compare.title, compare.note].join(" ") : "",
      converter ? [converter.title, converter.intro, converter.note].join(" ") : "",
      rewardCalc ? [rewardCalc.title, rewardCalc.intro, rewardCalc.note].join(" ") : "",
      valueCalc ? [valueCalc.title, valueCalc.intro, valueCalc.note].join(" ") : ""].join(" ").trim();
    const words = body ? wordCount(body) + (calcText ? wordCount(calcText) : 0) + (limitText ? wordCount(limitText) : 0) : 0;
    const page = d.page == null ? words >= MIN_PAGE_WORDS : d.page;
    if (d.page === true && words < MIN_PAGE_WORDS) fail(`"page: true" needs a body of at least ${MIN_PAGE_WORDS} words (has ${words}); short items stay in the feed.`);
    if (page && d.category !== "recap" && !d.seoTitle && typeof d.title === "string" && (d.title + " | Avhishek").length > 65) fail(`The page title "${d.title} | Avhishek" would be cut off in search results; add a seoTitle of 65 characters or fewer.`);
    if (page && !d.seoDescription && typeof d.summary === "string" && d.summary.length > 160) fail(`"summary" is ${d.summary.length} characters, longer than search results show; add a seoDescription of 120 to 160 characters.`);
    if (body && !page) warn(`Has a body of ${words} words but no page of its own; only the summary is shown.`);

    if (errors.length > before) continue;
    if (d.draft && !drafts && !fixture) continue;

    const bankId = d.issuer ? `bank-${slugify(d.issuer)}` : null;
    items.push({
      slug,
      file: rel,
      fixture,
      draft: !!d.draft,
      type: d.type,
      title: d.title,
      seoTitle: d.seoTitle || null,
      summary: d.summary,
      seoDescription: d.seoDescription || null,
      socialTitle: d.socialTitle || null,
      socialDescription: d.socialDescription || null,
      category: d.category,
      published: d.published,
      updated: d.updated || null,
      issuer: d.issuer || null,
      merchant: d.merchant || null,
      cards: d.cards || [],
      tags: d.tags || [],
      confirmation: d.type === "news" ? d.confirmation : null,
      sources: Array.isArray(sources) ? sources : [],
      link: d.link || null,
      related: d.related || [],
      reviews: Array.isArray(d.reviews) ? d.reviews : [],
      offers: Array.isArray(d.offers) ? d.offers : [],
      effective,
      image,
      cta,
      readNext,
      tile,
      page,
      archived: !!d.archived,
      section: d.section || null,
      offer,
      calculator,
      limitChecker,
      converter,
      transferCalc: d.transferCalc || null,
      compare,
      scratch,
      video,
      rewardCalc,
      valueCalc,
      words,
      bodyHtml: rendered.html,
      headings: rendered.headings,
      faq: faqFromBody(body),
      support: bankId && anchors.support.has(bankId) ? bankId : null,
      pay: bankId && anchors.pay.has(bankId) ? bankId : null,
    });
  }

  // Cross-item checks: duplicates and related slugs.
  const byTitle = new Map();
  const byOffer = new Map();
  for (const item of items) {
    const key = core.normalise(item.title);
    if (byTitle.has(key)) errors.push(`${item.file}: same title as ${byTitle.get(key)}. Edit the existing file instead of adding a duplicate.`);
    else byTitle.set(key, item.file);
    if (item.offer && (item.offer.link || item.offer.terms)) {
      const okey = `${item.offer.terms || item.offer.link}|${item.offer.ends}`;
      if (byOffer.has(okey)) errors.push(`${item.file}: same offer terms and end date as ${byOffer.get(okey)}. Edit the existing file instead.`);
      else byOffer.set(okey, item.file);
    }
  }
  const slugs = new Set(items.map((i) => i.slug));
  for (const item of items) {
    for (const rel of item.related) if (!slugs.has(rel)) errors.push(`${item.file}: related "${rel}" doesn't match any published update.`);
    if (item.readNext && (!slugs.has(item.readNext.slug) || item.readNext.slug === item.slug)) errors.push(`${item.file}: readNext "${item.readNext.slug}" doesn't match another published update.`);
  }

  return { items: core.sortItems(items), errors, warnings };
}
