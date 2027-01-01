# Publishing news and offers on /updates

Every item on [avhishek.in/updates](https://avhishek.in/updates) is one Markdown
file in `content/updates/`. A build script turns those files into the feed, the
article pages, the archive, the RSS feed, the sitemap entries and the homepage's
"Latest updates". You never edit page HTML by hand.

## The quickest way: ask Claude Code

Paste what you posted on WhatsApp or Telegram, plus the source link, and say:

> Publish this on /updates as an offer (or news). Source: <official link>.
> I checked the terms today.

Claude Code then writes the file, runs `pnpm build:updates` and
`pnpm test:updates`, and opens a pull request. Merge it and Vercel deploys.

What to include in the message, so nothing has to be guessed:

| For news | For offers |
| --- | --- |
| The headline and what changed | What the offer is and the bank or brand |
| The bank or issuer | Discount or cashback, cap and minimum spend, **only if the terms say so** |
| The source link, and whether it is official or a report | Start and end date (and time, if it ends at a set time) |
| Whether you want a full article (150+ words) or just a feed item | Eligible cards, promo code, eligibility |
| | The official offer page and/or terms link |
| | The date you checked the terms |

Claude must not fill in a rate, cap, date, code or link that isn't in your
message or the official source. Anything unknown is left out, and the page
simply doesn't show it.

## Doing it by hand

1. Copy `content/updates/_template-news.md` or `_template-offer.md` to
   `content/updates/<url-name>.md`. The file name becomes the URL, so use
   lowercase words and hyphens, for example `hdfc-infinia-devaluation-2026.md`.
2. Fill in the fields (see below) and delete the ones you don't need.
3. Run `pnpm build:updates`. It checks every file and stops with a clear message
   if something is wrong. Nothing is written until everything passes.
4. Run `pnpm preview:updates` to look at it on http://localhost:3000/updates
   (this preview also shows the sample fixtures and drafts).
5. Commit the Markdown file **and** the generated files, push to a branch and
   open a pull request.

`pnpm check:updates` (also run by `pnpm test:updates`) fails if someone edited a
Markdown file but forgot to rebuild.

## Fields

```yaml
---
type: news                      # news or offer
title: HDFC Infinia caps SmartBuy rewards at 15,000 points
summary: One or two sentences (under 260 characters). Shown in the feed, search results and link previews.
seoTitle: "HDFC Infinia SmartBuy Cap: 15,000 Points | Avhishek"   # needed when "<title> | Avhishek" is over 65 characters
seoDescription: "…"   # 120 to 160 characters; needed when the summary is over 160. Put the key figure in the first 100.
section: tech         # only for posts off the card beat (apps, gadgets): keeps them out of the card feed, homepage and bento; listed under "Tech, off the card beat" on /updates
category: devaluation           # see the list below
published: 2026-10-14 18:30     # IST; the time is optional
updated: 2026-10-15             # optional; set it when you correct or add something
effective:                      # devaluations only: the day each change takes effect (IST), shown on the
  - date: 2027-01-10            # devaluation calendar in the Devaluations tab of /updates. One entry per date,
    label: "₹99 redemption fee"  # label up to 70 characters. Only dates the source states.
issuer: HDFC Bank               # bank or card issuer, as written in the bank support directory
merchant: Amazon                # optional, for offers and co-brands
cards: [HDFC Infinia, HDFC Diners Black]   # optional
tags: [smartbuy, reward points]            # optional extra search words
confirmation: official          # news only: official, reported or unconfirmed
link: /card-reviews/hsbc-live-plus         # optional: a related page on this site
related: [another-update-file-name]        # optional: pin related updates
reviews: [eternal-sbi-card]                 # optional: card reviews this affects; shows under "Latest on this card" there
offers: [HSBC Live+, HSBC TravelOne]       # optional: affiliate offer banners (names from scripts/offers/cards.mjs), placed where the body has a {{offers}} line
image: /assets/updates/infinia.webp        # optional, with imageAlt; shown at the top of the article
imageAlt: What the image shows
cta:                            # optional button under the byline, opens in a new tab
  label: Notify me on slice     # not for affiliate links (those go only on review Apply buttons)
  url: https://...
tile:                           # the fact tile beside the headline in the feed
  figure: 2.5%                  # the one number or date the item is about, up to 6 characters
  caption: extra valueback      # a few words under it, up to 20 characters
  logo: /assets/bank-logos/hdfc.svg        # optional; without it the issuer's name is shown
  invertOnDark: true            # optional; for a black logo that would vanish in dark mode
page: true                      # optional; see "Feed item or full article"
archived: false                 # optional; true moves old news to the archive
draft: true                     # optional; drafts are never published
sources:                        # news needs at least one
  - label: HDFC Bank notice to cardholders
    url: https://www.hdfcbank.com/...
    kind: official              # official, report or community
---
```

Offers add an `offer:` block:

```yaml
offer:
  value: 10% instant discount   # only if the official terms state it
  cap: ₹1,500 per card
  minSpend: ₹5,000
  starts: 2026-10-01            # optional
  ends: 2026-10-31              # a date (ends 11:59 pm IST), a date and time, or "ongoing"
  eligibility: Credit card EMI transactions only
  code: SAVE10                  # promo code, if there is one
  link: https://...             # official offer page
  terms: https://...            # official terms and conditions
  verified: 2026-10-14          # the date you checked the official terms
  checkedAgainst: PNB's official poster   # optional; replaces "the official terms" in the offer box when you checked something else official
```

### Categories

News: `launch`, `devaluation`, `revaluation` (a change in cardholders' favour), `banking`, `regulatory` (RBI and regulation),
`rewards` (rewards and benefits changes), `announcement`, `recap` (the monthly roundup: one file per month named like `november-2026.md`; it is published at /recap/<month>-<year>, the /recap hub and the homepage tile count the Type column of its tables, "## <Month> in one line each" fills the lines on the hub's poster, and "## Coming in <Month>" feeds the hub's next-month list; the article adds bank and type filters by itself from the bold name that starts each row, so begin every row with **Bank or card name**; a new bank needs a line in `RECAP_LOGOS` in `scripts/updates/build.mjs`. When something changes after the recap is out, keep the row and add `[Update: what changed](/updates/<slug>)` after its other link: it shows as a note under the text).

Offers: `card-offer`, `gift-card`, `cashback`, `spend-offer` (spend a target, earn a bonus), `shopping`, `travel`,
`limited` (limited-time promotions).

### Feed tile and images

Each feed card has a square fact tile beside the headline: the bank's logo
from `assets/bank-logos/`, one key figure in the category colour, and a short
caption, all set in `tile:`. Take the figure and caption from the item's own
facts (its summary, offer block or source), never a number that isn't in
them. Items without a tile show no picture in the feed.

Posters and PDF screenshots go in `image:`. They appear at the top of the
article, not in the feed, where their small print can't be read. Use the bank's or merchant's own poster or a picture you made; never
a stock photo. Put the file in `assets/updates/`.

### Link previews

When an article link is shared (WhatsApp, X, Telegram, LinkedIn), apps show a
1200×630 studio photo made for the post: a card, the tile's logo or the site's
"a." icon on a stone plinth, a short headline, and the category with its date.

Add the post to `scripts/og/updates.mjs` with a three-line headline, one short
line below it and, when the post is about one card, that card's image. Use only
facts from the post. A post that isn't listed still gets an image with its full
title and logo.
Give each new post or page its own background that suits its words, such as a
cinema for movie offers or a petrol pump for a fuel fee, instead of reusing one.
Save the 1920×1080 photo as `scripts/og/studio/sets/<name>.webp` and add a line
to `SETS` in `scripts/og/build.mjs`. Then render and rebuild:

```sh
pnpm build:og        # writes assets/og/updates/<slug>.jpg and assets/og/manifest.json
pnpm build:updates   # points the article's og:image at the card
```

`pnpm build:og` needs Playwright's Chromium (`pnpm dlx playwright install chromium`).
Without a card, the article falls back to its `image:` poster, then to the
Updates image. Fixed pages' preview images are set in `scripts/og/pages.mjs`
(raise the image's `?v=` in the page when it changes); `pnpm check:og` fails
when any image is out of date.

### Social share title and scratch card

`socialTitle` and `socialDescription` (optional) replace the title and description
that WhatsApp, X, Telegram and LinkedIn show for the article; search still uses
`seoTitle` / `seoDescription`.

A promo code can sit under a scratch card. Add a `scratch:` block and put
`{{scratch}}` on its own line in the body. The code is in the page HTML, so it
reads without JavaScript; `assets/updates-scratch.js` lays the latex strip over it
(keyboard: Enter reveals it), then shows a copy button.

```yaml
scratch:
  code: TUCINFCS30POK           # required
  brand: CIBIL                  # required; alt text when there's a logo
  logo: /assets/updates/cibil-wordmark-white.png   # optional, white on transparent
  tag: Premium, 12 months       # optional, top right
  label: Scratch to reveal your code
  revealedLabel: 30% off, tap the code to copy
  color: "#0a8fb8"              # card metal colour (brand colour)
```

### Fee calculator

A devaluation that adds a percentage fee above a threshold can carry a slider
that shows the fee for any amount. Add a `calculator:` block and put
`{{calculator}}` on its own line in the body where it should appear (without
the marker it goes at the end of the body):

```yaml
calculator:
  title: Check your fee                 # optional
  intro: Move a slider to see what the bank would charge.   # optional
  gst: true                             # optional; shows "+ GST" after the fee
  sliders:
    - label: One transport payment
      threshold: 30000                  # fee applies above this amount
      rate: 1                           # percent
      cap: 2000                         # optional maximum fee
      max: 100000                       # slider range
      step: 1000                        # optional, default 1000
      value: 40000                      # starting value, optional
      chargedOn: the full payment       # what the percentage is of
```

Take the threshold, rate and cap from the official source only.

### Credit limit checker

Cards issued against a fixed deposit can carry an FD slider that shows the
credit limit and which cards that FD qualifies for. Add a `limitChecker:` block
and put `{{limit-checker}}` on its own line in the body:

```yaml
limitChecker:
  title: Know your credit limit         # optional
  intro: Slide to your FD amount.       # optional
  ratio: 90                             # limit as a percent of the FD
  min: 10000                            # slider range
  max: 1200000
  step: 1000                            # optional, default 1000
  value: 150000                         # starting value, optional
  cards:
    - name: Millennia
      minFd: 111112                     # minimum FD for this card
      maxLimit: 500000                  # the card's highest limit
```

Take the minimum FD and maximum limit from the bank's own page, and say in the
intro where the ratio comes from.

### Points converter

Points-transfer posts (a card's reward points to an airline or hotel programme)
can carry a converter: the reader picks their card, types or slides their
points and sees what they get. Add a `converter:` block and put `{{converter}}`
on its own line in the body:

```yaml
converter:
  title: Convert your points            # optional
  intro: Pick your card and enter your balance.   # optional
  fromLabel: Membership Rewards points
  toLabel: Maharaja Points
  min: 900                              # minimum transfer
  max: 900000                           # maximum transfer
  step: 100                             # slider step, optional
  value: 30000                          # starting value, optional
  note: Minimum 900 points a transfer.  # optional line under the result
  rates:
    - name: Platinum Card, Centurion    # the cards that share this ratio
      from: 5
      to: 2
```

The result is rounded down to whole points. Take every ratio and limit from the
partner's or the bank's own page.

### Axis transfer calculator

An Axis post can carry a small version of /calculator/axis-transfer-ratios:
card, partner and points in one row, the miles you get, the old ratio where
Axis cut it, and a link to the full page. Add `transferCalc: axis` to the
frontmatter and put `{{transfer-calc}}` on its own line where it should sit.
The ratios come from `assets/axis-transfer-data.js`, so there is nothing to
fill in; the maths and wording are in `assets/updates-axis.js`.

### Yearly value calculator

A card launch or revamp can carry a calculator that adds up a year: monthly
spend sliders that earn points (one can carry a % fee, like a rent fee), perks
counted in uses a year (a capped BOGO, a capped monthly cashback) and the annual
fee, waived or charged. Add a `valueCalc:` block and put `{{value}}` on its own
line in the body. Maths in `assets/updates-value.js`, shared by the build and
the browser.

```yaml
valueCalc:
  title: Work out a year on Simply Cash   # optional
  intro: Slide to what you spend in a month.   # optional
  per: 150                              # ₹ per block of points
  pointValue: 0.5                       # ₹ a point
  gst: 18                               # on fees
  spends:
    - label: Regular spends
      points: 5                         # points per block
      max: 200000
      step: 5000
      value: 50000
    - label: Rent, MCC 6513
      points: 1
      max: 100000
      fee: 1                            # optional % fee on this spend (+ GST)
      feeLabel: 1% rent fee
  perks:
    - label: Months you use the BOGO
      each: 500                         # ₹ per use
      max: 12
      value: 12
      unit: months
  fee:
    label: Annual fee
    amount: 2500
    waivedLabel: Waived
    chargedLabel: Charged
  note: How the numbers are worked out.  # optional
```

Take every rate, cap and fee from the official terms.

## How offer status works

Status is worked out in Indian Standard Time, in the visitor's browser, every
time the page loads, so it is right even if the site hasn't been rebuilt.

| Status | When |
| --- | --- |
| Active | `verified` is set, and now is between `starts` and `ends` |
| Upcoming | `verified` is set, and `starts` is still ahead |
| Expired | `ends` has passed. The offer leaves the main list but stays in the archive |
| Needs verification | No `verified` date, or no `ends`, or an `ongoing` offer not re-checked in the last 30 days |

An offer is never shown as active just because it has no end date. To keep an
ongoing offer active, re-check it and update `verified` at least every 30 days.

There are no countdown timers. If an offer ends early, change `ends` to the real
end date and add `updated`.

## Feed item or full article

- A short item (no body, or a body under 150 words) stays in the feed only. Its
  title links to `link` if you set one, otherwise it has no page of its own.
- Write 150 words or more below the frontmatter and the item gets its own page at
  `/updates/<file-name>`, with the byline, reading time, sources, share buttons,
  related updates and a sitemap entry. You can force this off with `page: false`.
- The body supports paragraphs, `##` and `###` headings, `-` and `1.` lists,
  `> quotes`, `**bold**`, `*italic*`, `` `code` `` and `[links](https://...)`.
  Raw HTML is not allowed.
- A screenshot or poster on its own line, `![What it shows](/assets/updates/file.webp "Optional caption")`,
  becomes a figure in the body. Tall phone screenshots are shown narrower and
  wide banners at a reduced width. Use each picture once and only where it shows
  something the text doesn't.

Brief offers should stay feed items. Only write an article when there is
something to explain.

## Correcting, archiving and removing

- **Correct a post:** edit its file, set `updated` to today, rebuild. The page,
  feed and sitemap pick up the change. Don't create a second file for the same
  news; the build refuses two items with the same title or the same offer terms
  and end date.
- **Archive old news:** add `archived: true`. It leaves the main list but stays in
  the archive and keeps its page.
- **Expired offers:** nothing to do. They archive themselves.
- **Unpublish:** add `draft: true` (or delete the file) and rebuild. The build
  removes the generated page.

## Accuracy rules

- Every item needs a source. Prefer the bank's or merchant's own page.
- A third-party report is `kind: report` and the news is `confirmation: reported`.
  A forum or social post is `kind: community`, and the news is `unconfirmed`.
  The page labels these clearly.
- Never fill in a rate, cap, minimum spend, date, code, eligibility or link that
  the source doesn't state. Leave the field out instead.
- Affiliate links must follow the rule in `AGENTS.md` (only on "Apply" buttons, `rel="sponsored"`).
  The feed doesn't add affiliate links on its own.

## Sharing

Each article has WhatsApp, Telegram, X and copy-link buttons that share its own
URL. Feed-only items share `avhishek.in/updates#<file-name>`, which opens the feed
at that item (and shows it even after it has ended). Posting to the WhatsApp
channel, Telegram and X is still done by hand; nothing is posted automatically.

## What the build writes

| File | What it is |
| --- | --- |
| `updates.html` | The hub. Only the parts between `<!-- updates:… -->` markers are generated; edit the rest like any page |
| `updates/<file-name>.html` | Article pages, from `scripts/updates/templates/page.html` |
| `updates/archive.html` | Every item, including ended offers (not indexed, but crawlable) |
| `updates/feed.xml` | RSS feed of the latest 50 items |
| `assets/updates-index.json` | Summaries for search and filters (no article bodies) |
| `sitemap.xml` | `/updates` and article pages, between markers |
| `home.html` | The three latest current items, between markers |

The header and footer in `scripts/updates/templates/page.html` are a copy of the
site's. When the nav or footer changes on the other pages, change it there too
and rebuild.

### Charts from tables

Put `{{stats}}`, `{{chart}}` or `{{chart stack}}` on its own line right before a
Markdown table, with a blank line between them. The build turns that table into
a chart; the figures stay in the table.

- `{{stats}}`: `Label | Value | Change` → number tiles (the first one is big).
  A change starting with `+` shows red, `−` green, anything else grey.
- `{{chart}}`: `Name | Logo | Sector | Before | After` → one bar per row with
  the bank logo, sized by the last column, a faint mark at the earlier figure
  and the % change. `Logo` (a path in `assets/bank-logos/`) and `Sector`
  (colours the bar) are optional; `–` means no figure.
- `{{chart stack}}`: `Label | Part A | Part B` → stacked bars with each row's
  total and the change from the row above.
