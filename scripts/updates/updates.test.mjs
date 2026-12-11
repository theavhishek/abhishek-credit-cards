// Tests for the /updates content pipeline. Run with: pnpm test:updates
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { core, parseFrontmatter, renderMarkdown, loadItems, ROOT } from "./lib.mjs";

const ist = (s) => Date.parse(s.replace(" ", "T") + "+05:30");

test("an image on its own line becomes a figure with its size and caption", () => {
  const problems = [];
  const { html } = renderMarkdown('![Invite banner](/assets/updates/idfc-first-smart-salary-invite-banner.webp "In the app")', problems);
  assert.deepEqual(problems, []);
  assert.match(html, /<figure class="up-body-figure is-strip"><img src="\/assets\/updates\/idfc-first-smart-salary-invite-banner.webp" alt="Invite banner" width="913" height="171" loading="lazy" decoding="async"><figcaption>In the app<\/figcaption><\/figure>/);
  const bad = [];
  renderMarkdown("![x](https://example.com/a.png)", bad);
  assert.equal(bad.length, 1);
});

test("dates are read as India time", () => {
  assert.equal(core.toMs("2026-10-31", "start"), Date.parse("2026-10-30T18:30:00Z"));
  assert.equal(core.toMs("2026-10-31", "end"), Date.parse("2026-10-31T18:29:59.999Z"));
  assert.equal(core.toMs("2026-10-31 18:00", "start"), Date.parse("2026-10-31T12:30:00Z"));
  assert.equal(core.istDayKey(Date.parse("2026-10-31T19:00:00Z")), "2026-11-01");
  assert.equal(core.isValidDate("2026-02-30"), false);
  assert.equal(core.isValidDate("2026-10-14 24:00"), false);
  assert.equal(core.isValidDate("2026-10-14 23:59"), true);
});

test("offer status follows the validity window in IST", () => {
  const offer = { starts: "2026-10-10", ends: "2026-10-31", verified: "2026-10-09" };
  assert.equal(core.offerStatus(offer, ist("2026-10-09 23:59")), "upcoming");
  assert.equal(core.offerStatus(offer, ist("2026-10-10 00:00")), "active");
  assert.equal(core.offerStatus(offer, ist("2026-10-31 23:59")), "active");
  assert.equal(core.offerStatus(offer, ist("2026-11-01 00:00")), "expired");
  // 23:30 UTC on 31 Oct is already 1 Nov in India.
  assert.equal(core.offerStatus(offer, Date.parse("2026-10-31T18:30:00Z")), "expired");
});

test("an offer is never active without verification or an end date", () => {
  const now = ist("2026-10-14 12:00");
  assert.equal(core.offerStatus({ ends: "2026-10-31" }, now), "unverified");
  assert.equal(core.offerStatus({ verified: "2026-10-14" }, now), "unverified");
  assert.equal(core.offerStatus({}, now), "unverified");
  // Ended offers read as expired even if they were never verified.
  assert.equal(core.offerStatus({ ends: "2026-10-01" }, now), "expired");
});

test("ongoing offers need a re-check every 30 days", () => {
  const offer = { ends: "ongoing", verified: "2026-10-01" };
  assert.equal(core.offerStatus(offer, ist("2026-10-31 12:00")), "active");
  assert.equal(core.offerStatus(offer, ist("2026-11-01 12:00")), "unverified");
});

test("timed end dates end at that minute", () => {
  const offer = { ends: "2026-10-14 18:00", verified: "2026-10-13" };
  assert.equal(core.offerStatus(offer, ist("2026-10-14 18:00")), "active");
  assert.equal(core.offerStatus(offer, ist("2026-10-14 18:01")), "expired");
  assert.equal(core.validityText(offer), "Until 14 Oct 2026, 6:00 pm IST");
  assert.equal(core.validityText({ starts: "2026-10-01", ends: "2026-10-31" }), "1 Oct 2026 to 31 Oct 2026, 11:59 pm IST");
  assert.equal(core.validityText({}), "End date not confirmed");
});

test("frontmatter parser reads the supported subset and rejects the rest", () => {
  const { data, body } = parseFrontmatter(`---
type: offer
title: "Quoted: title"
cards: [One, "Two, with comma"]
draft: false
sources:
  - label: Terms
    url: https://example.com/a#b
    kind: official
offer:
  value: 10% off
  ends: 2026-10-31 23:00
---
Body text
`);
  assert.equal(data.title, "Quoted: title");
  assert.deepEqual(data.cards, ["One", "Two, with comma"]);
  assert.equal(data.draft, false);
  assert.deepEqual(data.sources, [{ label: "Terms", url: "https://example.com/a#b", kind: "official" }]);
  assert.equal(data.offer.ends, "2026-10-31 23:00");
  assert.equal(body.trim(), "Body text");
  assert.throws(() => parseFrontmatter("---\ntitle: a\ntitle: b\n---\n"), /appears twice/);
  assert.throws(() => parseFrontmatter("---\nsummary: |\n---\n"), /Multi-line/);
  assert.throws(() => parseFrontmatter("title: no fence\n"), /must start/);
});

test("markdown escapes HTML and only allows safe links", () => {
  const problems = [];
  const { html } = renderMarkdown("Hello <script>x</script> **bold** [ok](https://a.com) [bad](javascript:alert(1))\n\n## Head\n\n- one\n- two", problems);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<a href="https:\/\/a.com" target="_blank" rel="noopener noreferrer">/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /<h2 id="head">Head<\/h2>/);
  assert.match(html, /<ul><li>one<\/li><li>two<\/li><\/ul>/);
  assert.equal(problems.length, 1);
});

test("markdown preserves paragraphs within a single blockquote", () => {
  const { html } = renderMarkdown("> First line\n> continues.\n>\n> Second paragraph.");
  assert.equal(html, '<blockquote class="up-quote"><p>First line continues.</p><p>Second paragraph.</p></blockquote>');
});

test("a quote attributed to an X status uses official embed markup and its timestamp", () => {
  const status = "https://x.com/noahrshinn/status/2131117076299579729";
  const { html } = renderMarkdown("> [Noah Shinn](" + status + ")\n>\n> First.\n>\n> Second.");
  assert.match(html, /class="twitter-tweet up-quote"/);
  assert.match(html, /data-dnt="true"/);
  assert.ok(html.includes('<details class="up-x-transcript"><summary>Read the full quote</summary><blockquote cite="' + status + '"><p>First.</p><p>Second.</p>'));
  assert.match(html, /Noah Shinn \(@noahrshinn\)/);
  assert.ok(html.includes('<a href="' + status + '" target="_blank" rel="noopener noreferrer">'));
  assert.match(html, /datetime="2026-12-10T20:01:19\.887Z"[^>]*>.*IST<\/time>/);
});

test("markdown allows tap-to-call phone links", () => {
  const problems = [];
  const { html } = renderMarkdown("Call [**02269445464**](tel:02269445464) or [x](tel:12ab)", problems);
  assert.match(html, /<a href="tel:02269445464"><strong>02269445464<\/strong><\/a>/);
  assert.equal(problems.length, 1);
});

test("markdown tables render as review-style tables", () => {
  const problems = [];
  const { html } = renderMarkdown("## Fees\n\n| Due | Fee |\n|---|---|\n| ₹500 or less | **NIL** |\n| <b>x</b> | ₹500 |", problems);
  assert.match(html, /<div class="rv-table-wrap" role="region" aria-label="Fees" tabindex="0"><table class="rv-table">/);
  assert.match(html, /<thead><tr><th scope="col">Due<\/th><th scope="col">Fee<\/th><\/tr><\/thead>/);
  assert.match(html, /<td><strong>NIL<\/strong><\/td>/);
  assert.match(html, /&lt;b&gt;x/);
  assert.equal(problems.length, 0);
  renderMarkdown("| a | b |\n| c | d |", problems);
  assert.equal(problems.length, 1);
});

test("filters: default view hides ended and unverified offers", () => {
  const now = ist("2026-10-14 12:00");
  const items = [
    { slug: "n", type: "news", title: "HDFC news", summary: "", category: "devaluation", issuer: "HDFC Bank" },
    { slug: "old", type: "news", title: "Old", summary: "", category: "banking", archived: true },
    { slug: "a", type: "offer", title: "Active", summary: "", category: "cashback", merchant: "Myntra", offer: { ends: "2026-10-31", verified: "2026-10-14", code: "SAVE10" } },
    { slug: "e", type: "offer", title: "Ended", summary: "", category: "cashback", offer: { ends: "2026-10-01", verified: "2026-09-01" } },
    { slug: "u", type: "offer", title: "Unverified", summary: "", category: "cashback", offer: {} },
  ];
  const pick = (state) => items.filter((i) => core.matches(i, state, now)).map((i) => i.slug).join();
  assert.equal(pick({ view: "all" }), "n,a");
  assert.equal(pick({ view: "offers" }), "a");
  assert.equal(pick({ view: "devaluations" }), "n");
  assert.equal(pick({ view: "devaluations", show: "all" }), "n");
  assert.equal(pick({ view: "all", show: "archive" }), "old,e");
  assert.equal(pick({ view: "all", show: "all" }), "n,old,a,e,u");
  assert.equal(pick({ view: "all", q: "save10" }), "a");
  assert.equal(pick({ view: "all", q: "hdfc devaluation" }), "n");
  assert.equal(pick({ view: "all", bank: "Myntra" }), "a");
  assert.equal(pick({ view: "all", cat: "devaluation" }), "n");
});

test("feed cards show the item's fact tile beside the headline, not its image", () => {
  const item = { slug: "x", type: "news", title: "T", summary: "S", category: "devaluation", published: "2026-10-14", confirmation: "official", issuer: "PNB",
    image: { src: "/assets/updates/x.jpg", thumb: "/assets/updates/x-thumb.webp", width: 1024, height: 1536, alt: "Poster" },
    tile: { figure: "₹99", caption: "per redemption", logo: "/assets/bank-logos/punb.svg" } };
  const html = core.renderItem(item);
  assert.match(html, /class="up-item up-news has-thumb"/);
  assert.match(html, /<span class="up-thumb up-tile" data-cat="devaluation" aria-hidden="true"><span class="up-tile-mark"><img class="up-tile-logo" src="\/assets\/bank-logos\/punb.svg" alt=""/);
  assert.match(html, /<span class="up-tile-figure">₹99<\/span><span class="up-tile-caption">per redemption<\/span>/);
  assert.doesNotMatch(html, /x-thumb\.webp|x\.jpg/);
  assert.match(html, /<div class="up-item-head">.*<h3 class="up-title">T<\/h3><\/div><div class="up-item-body"><p class="up-summary">S<\/p>/);
  delete item.tile.logo;
  assert.match(core.renderItem(item), /<span class="up-tile-name">PNB<\/span>/);
  delete item.tile;
  assert.doesNotMatch(core.renderItem(item), /up-thumb|up-item-head/);
});

test("the repo's content is valid", () => {
  const { errors } = loadItems();
  assert.deepEqual(errors, []);
});

test("the sample fixtures are valid and cover every offer status", () => {
  const now = Date.now();
  const { items, errors } = loadItems({ fixtures: true, drafts: true, now });
  assert.deepEqual(errors, []);
  const statuses = new Set(items.filter((i) => i.fixture && i.offer).map((i) => core.offerStatus(i.offer, now)));
  for (const s of ["active", "upcoming", "expired", "unverified"]) assert.ok(statuses.has(s), `missing ${s}`);
});

test("validation catches common mistakes", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "updates-"));
  const file = path.join(ROOT, "content/updates", `zz-test-${path.basename(dir)}.md`);
  const write = (text) => fs.writeFileSync(file, text);
  try {
    write(`---\ntype: offer\ntitle: Test offer for validation\nsummary: A summary long enough to pass the length warning check.\ncategory: devaluation\npublished: 2026-10-14\nexpires: 2026-10-20\nreviews: [no-such-review]\noffer:\n  verified: 2026-10-14\n---\n`);
    const { errors } = loadItems();
    const text = errors.join("\n");
    assert.match(text, /Unknown field "expires"/);
    assert.match(text, /Category "devaluation" is for news items/);
    assert.match(text, /verified offer needs the official offer.link or offer.terms/);
    assert.match(text, /reviews "no-such-review" doesn't match a page in card-reviews/);
  } finally {
    fs.rmSync(file, { force: true });
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("generated files are up to date", () => {
  execFileSync(process.execPath, [path.join(ROOT, "scripts/updates/build.mjs"), "--check"], { stdio: "pipe" });
});

test("fee calculator: read from the frontmatter and baked into the article", () => {
  const { items } = loadItems();
  const item = items.find((i) => i.slug === "sbi-card-transport-fuel-fee-december-2026");
  assert.deepEqual(item.calculator.sliders.map((s) => [s.threshold, s.rate, s.value]), [[30000, 1, 40000], [50000, 1, 60000]]);
  const html = fs.readFileSync(path.join(ROOT, "updates/sbi-card-transport-fuel-fee-december-2026.html"), "utf8");
  assert.match(html, /<section class="rv-calc up-calc" data-calc id="fee-calculator"/);
  assert.match(html, /Fee <strong>₹400<\/strong><span class="up-calc-gst"> \+ GST<\/span>/);
  assert.match(html, /Fee <strong>₹600<\/strong>/);
  assert.match(html, /<script src="\/assets\/updates-calc\.js\?v=/);
  assert.doesNotMatch(html, /\{\{calculator\}\}/);
});

test("credit limit checker: read from the frontmatter and baked into the article", () => {
  const { items } = loadItems();
  const item = items.find((i) => i.slug === "hdfc-credit-cards-against-fixed-deposit-2026");
  assert.equal(item.limitChecker.ratio, 90);
  assert.equal(item.limitChecker.cards.length, 12);
  const html = fs.readFileSync(path.join(ROOT, "updates/hdfc-credit-cards-against-fixed-deposit-2026.html"), "utf8");
  assert.match(html, /<section class="rv-calc up-calc up-limit" data-limit data-ratio="90" id="limit-checker"/);
  assert.match(html, /Credit limit <strong class="up-limit-total">₹1,35,000<\/strong>/);
  assert.match(html, /<li data-ok data-min-fd="111111" data-max-limit="800000"><span class="up-limit-name">Millennia<\/span><span class="up-limit-val">₹1,35,000<\/span><\/li>/);
  assert.match(html, /<li data-min-fd="333333" data-max-limit="800000"><span class="up-limit-name">Regalia Gold<\/span><span class="up-limit-val">Add ₹1,83,333 to your FD<\/span><\/li>/);
  assert.match(html, /<script src="\/assets\/updates-limit\.js\?v=/);
  assert.doesNotMatch(html, /\{\{limit-checker\}\}/);
});

test("points converter: read from the frontmatter and baked into the article", () => {
  const { items } = loadItems();
  const item = items.find((i) => i.slug === "amex-membership-rewards-air-india-maharaja-club");
  assert.deepEqual(item.converter.rates.map((r) => [r.from, r.to]), [[5, 2], [3, 1]]);
  assert.equal(item.converter.min, 900);
  assert.equal(item.converter.max, 900000);
  const html = fs.readFileSync(path.join(ROOT, "updates/amex-membership-rewards-air-india-maharaja-club.html"), "utf8");
  assert.match(html, /<section class="rv-calc up-calc up-conv" data-conv data-min="900" data-max="900000"/);
  assert.match(html, /You get <strong class="up-conv-total">12,000<\/strong> Maharaja Points/);
  assert.match(html, /<input type="radio" name="conv-rate" value="1" data-from="3" data-to="1">/);
  assert.match(html, /<script src="\/assets\/updates-convert\.js\?v=/);
  assert.doesNotMatch(html, /\{\{converter\}\}/);
});

test("reviews show the updates that list them under \"Latest on this card\"", () => {
  const html = fs.readFileSync(path.join(ROOT, "card-reviews/eternal-sbi-card.html"), "utf8");
  assert.match(html, /<!-- updates:related:start -->\s*<section id="latest-news" class="rv-section rv-news"/);
  assert.match(html, /href="\/updates\/sbi-card-transport-fuel-fee-december-2026"/);
  const other = fs.readFileSync(path.join(ROOT, "card-reviews/rbl-jalsa-credit-card.html"), "utf8");
  assert.match(other, /<!-- updates:related:start --><!-- updates:related:end -->/);
});

test("{{offers}} places the listed card offer banners in the article", () => {
  const html = fs.readFileSync(path.join(ROOT, "updates/hsbc-apple-pay-india-2026.html"), "utf8");
  assert.match(html, /<ul class="ofs-inline" aria-label="Card offers">/);
  assert.match(html, /href="https:\/\/linkzip\.in\/uipuhv" target="_blank" rel="sponsored noopener noreferrer"/);
  assert.match(html, /href="https:\/\/linkzip\.in\/nkpwym" target="_blank" rel="sponsored noopener noreferrer"/);
  assert.doesNotMatch(html, /\{\{offers\}\}/);
});

test("{{compare}} places the before/after bar card with bars sized to the larger amount", () => {
  const html = fs.readFileSync(path.join(ROOT, "updates/bobcard-credit-card-changes-january-2027.html"), "utf8");
  assert.match(html, /<figure class="up-compare" data-dir="up">/);
  assert.match(html, /<i style="width:62\.5%"><\/i>/);
  assert.match(html, /<span class="up-compare-bar is-after"><i style="width:100%"><\/i>/);
  assert.doesNotMatch(html, /\{\{compare\}\}/);
});

test("a Common questions section becomes FAQ data with plain-text answers", async () => {
  const { faqFromBody } = await import("./lib.mjs");
  const faq = faqFromBody("Intro.\n\n## Common questions\n\n### Is it **free**?\nNot yet, see [the page](https://x.test).\n\n### Empty one?\n\n## What I'd do\n\n### Not a question\nIgnored.");
  assert.deepEqual(faq, [{ question: "Is it free?", answer: "Not yet, see the page." }]);
  assert.deepEqual(faqFromBody("## Something else\n\n### Q\nA"), []);
});

test("Common questions render as review-style FAQ accordions with a topic icon", async () => {
  const { renderMarkdown } = await import("./lib.mjs");
  const { html } = renderMarkdown("Intro.\n\n## Common questions\n\n### How much does it cost?\n₹299 a month.\n\n### Is there forex markup?\nNo.\n\n## What I'd do\n\nWait.");
  assert.match(html, /<div class="rv-faq">/);
  assert.equal((html.match(/<details><summary><svg class="rv-faq-icon"/g) || []).length, 2);
  assert.match(html, /<details><summary><svg[^>]*><path d="M6 3h12"\/>.*How much does it cost\?<\/summary><p>₹299 a month.<\/p><\/details>/);
  assert.match(html, /<h2 id="what-i-d-do">|<h2 id="what-id-do">|<h2 id="what-i/);
  assert.doesNotMatch(html, /<h3/);
});
