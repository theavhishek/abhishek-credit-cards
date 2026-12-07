/* Daily deals on /deals: CRED Deal of the Day and slice Spark.
 *
 * Add one drop per CRED day or slice week, anywhere in the list (the page sorts), then run
 * `pnpm build:deals` and commit this file with deals.html and home.html.
 *
 * Rules
 * - Only deals Abhishek saw in the app (or posted). Never invent a brand, figure or time.
 * - Copy figures exactly as the app shows them. No "you save ₹X" maths.
 * - CRED Deal of the Day runs one day, slice Spark a week: a drop is live from `date` 00:00
 *   (or `starts`) to 23:59 on its last day (or `ends`), India time, then moves to "Past deals"
 *   on its own; nothing needs deleting. Deals show biggest discount first.
 *
 * Drop fields
 *   source  "cred" (Deal of the Day) or "slice" (Spark)                    required
 *   date    "YYYY-MM-DD", the day it went live (slice: first day of the week) required
 *   starts  "HH:MM" on that date, or "YYYY-MM-DD HH:MM"                     optional, default 00:00
 *   ends    "HH:MM" on that date, or "YYYY-MM-DD HH:MM"   optional, default 23:59 (CRED same day, slice day 7)
 *   title   heading instead of "CRED Deal of the Day" / "slice Spark"       optional
 *   note    one line under the heading                                      optional
 *   id      only if two drops share a source and date                       optional
 *   deals   list of deals                                                   required
 *
 * Deal fields (give exactly one of discount, flat or text)
 *   brand     "Cinepolis"                                                   required
 *   discount  29 -> "29% off" on CRED, "29% cashback" on slice
 *   flat      100 -> "₹100 off" / "₹100 cashback"
 *   text      anything else, shown as is ("Buy 1 Get 1")
 *   kind      "off" or "cashback", to override the source's default
 *   value     gift card value in ₹ ("on a ₹500 gift card")
 *   cap       maximum benefit in ₹ ("up to ₹150")
 *   min       minimum spend in ₹ ("on ₹299 or more")
 *   note      short extra line ("New users only")
 *   limit     "1 per user", "Once a day"
 *   validity  how long the gift card lasts ("12 months")
 *   use       where it works ("Online only", "Flights and hotels")
 *   cat       category if the brand isn't known: food, groceries, shopping, fashion, beauty,
 *             electronics, travel, rides, entertainment, health, home, jewellery, fuel, bills, learning
 *   ends      this deal ends earlier or later than the drop
 *   soldOut   true once the app shows it sold out
 *   logo      file name in assets/brands/ (without .webp) if the brand name doesn't match one.
 *             127 brands have an official app icon there; a new brand needs one added
 *             (128px webp) and a line in BRANDS in assets/deals-core.js.
 *
 * Example
 *   { source: "cred", date: "2026-12-08", deals: [
 *     { brand: "Cinepolis", discount: 29, value: 500 },
 *     { brand: "Amazon Pay", discount: 2, value: 2500 },
 *   ] },
 *   { source: "slice", date: "2026-12-08", deals: [
 *     { brand: "Swiggy", discount: 25, cap: 150, limit: "Once a day" },
 *   ] },
 */
window.DAILY_DEALS = {
  updated: "2026-12-07",
  drops: [],
};
