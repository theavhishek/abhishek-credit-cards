# Dates and status

All dates on the site are **India time (Asia/Kolkata, UTC+05:30)**. A date-only end such as `2026-12-31` lasts until 23:59:59 IST that day. `2026-12-31 18:00` ends after that minute.

## Which date is which

| Date | Meaning | Where it lives |
| --- | --- | --- |
| Published | First went live | `published` in update front matter, `datePublished` in JSON-LD |
| Modified | Visible content last changed | Review byline `<time>`, `updated` in update front matter, `dateModified` in JSON-LD |
| Verified / checked | A person read the official source on that day | `offer.verified` (updates), `verified` / `accessed` (movie offers), "Checked on" stamps |
| Starts / ends | When an offer, fee or benefit applies | `offer.starts` / `offer.ends`, `start` / `end`, `data-starts` / `data-ends` |

Never set a verified date from a build or deploy. It changes only when someone has re-read the source.

## Status rules (one per data type, all IST)

- **Updates offers**: `assets/updates-core.js` `offerStatus` gives active, upcoming, expired or needs verification. Pages are re-checked in the browser.
- **Movie offers**: `assets/movie-offers-core.js` `effectiveStatus`. Offers past `end` drop off the page on the next IST day without a rebake. The data is kept as history.
- **CRED / slice deals**: `assets/deals-core.js` gives live, upcoming or ended, with past drops kept.
- **Everything else** (review offer blocks, the recap "Coming in" list, any dated note): `assets/lifecycle.js`.

`scripts/dates/lifecycle.test.mjs` (`pnpm test:dates`) checks that lifecycle and updates-core agree on when something ends.

## lifecycle.js markup

```html
<aside data-life data-starts="2026-11-13" data-ends="2026-12-31">
  <a data-life-show="upcoming active" href="…">Apply</a>
  <p data-life-show="ended" hidden>The offer closed on 31 December 2026.</p>
</aside>
```

- States: `upcoming`, `active`, `ended`, plus `postponed` or `withdrawn` when set by hand with `data-life-status`.
- `data-life-on="YYYY-MM-DD"` marks a dated event as `future`, `today` or `past`.
- In a list with `data-life-split="#target"`, past events move into the target list (the recap hub's "Already happened").
- Nothing is removed. Ended content stays on the page as history, with the wording you give it.
- Add `hidden` to the ended-only children so readers without JavaScript see the live state.
- Load the helper with `<script src="/assets/lifecycle.js?v=N" defer></script>`. Generated update and recap pages already include it.

## Sitemap lastmod

`pnpm build:sitemap` (also run by `build:updates`, `build:movies` and `build:deals`) sets each `<lastmod>` from the newest `dateModified` in that page's JSON-LD. `/card-reviews` takes its newest review, and `/` takes the newest page. `pnpm check:sitemap` fails if they drift. Keep JSON-LD `dateModified` equal to the date the page shows.
