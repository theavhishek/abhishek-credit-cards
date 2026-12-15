# Transaction charges tool (/tools/transaction-charges)

Wallet load and utility bill fees for 14 card issuers, with a calculator and a side-by-side table.

## Files

| File | What it is |
| --- | --- |
| `data/transaction-charges/transaction-charges.json` | The research dataset: every rule, its sources, and the dataset's own test cases. Keep it as delivered; replace it with a newer export when banks change fees. |
| `data/transaction-charges/site-config.json` | The site layer: which categories are live (`launch_categories`), bank names and logos, card name clean-ups, card mappings for rules that name a card only in `card_scope`, and the public wording of notes. |
| `scripts/tx-charges/build.mjs` | Validates both files, runs the dataset's test cases, writes `assets/tx-charges-data.js` and bakes the bank picker and comparison tables into the page. |
| `assets/tx-charges-core.js` | The fee engine, shared by the build, the tests and the browser. |
| `assets/tx-charges.js/.css` | The page's calculator and table. |

`data/` is in `.vercelignore`; the site only serves the generated files.

## Updating fees

1. Edit or replace `transaction-charges.json` (new rule, changed rate, new source). Never set a fee you haven't read in the bank's own document.
2. If a new rule names a card only in `card_scope`, add its `eligible_cards` (and the matching `excluded_cards` on the bank-wide rule) under `rule_overrides` in `site-config.json`. The build fails if a bank ends up with two bank-wide rules for one category.
3. If a rule's `notes` should show on the page, write a plain version under `public_notes`. Dataset notes are research notes and are not shown.
4. Run `pnpm build:charges`, `pnpm test:charges`, then commit the data and the generated files. Bump `?v=` on `tx-charges-data.js` in the page.

## Adding rent, fuel, education and the rest

They are already in the dataset. Add the category to `launch_categories`, add a segment button in the calculator and a tab plus a `<!-- tx:table:<category> --><!-- /tx:table:<category> -->` block in the page, then build. Check `rule_overrides` for that category's card-specific rules first (Scapia, FIRST Private, HPCL Energie and others are already mapped).

## Rules the engine follows

- No number unless the rule is `verified` (or `explicit_no_fee`, which is ₹0), has `calculator_enabled`, has started, and its fee basis is clear. Everything else shows the reason (Not listed, Can't estimate, Sources disagree, Not started yet).
- A card the data doesn't place gets "Not checked for this card", never another group's rule.
- `gt` is strictly more than the limit, `gte` is the limit or more.
- `full_transaction` charges each payment; `full_aggregate` charges the whole period once it crosses; `excess` charges only the part above. Minimum and cap apply before 18% GST.
