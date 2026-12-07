/* Daily deals on /deals: CRED Deal of the Day and slice Spark.
 *
 * Add one drop per app per day, newest anywhere in the list (the page sorts), then run
 * `pnpm build:deals` and commit this file with deals.html and home.html.
 *
 * Rules
 * - Only deals Abhishek saw in the app (or posted). Never invent a brand, figure or time.
 * - Copy figures exactly as the app shows them. No "you save ₹X" maths.
 * - A drop shows as live from `date` 00:00 (or `starts`) until 23:59 (or `ends`), India time,
 *   then moves to "Past deals" on its own; nothing needs deleting.
 *
 * Drop fields
 *   source  "cred" (Deal of the Day) or "slice" (Spark)                    required
 *   date    "YYYY-MM-DD", the day it went live                              required
 *   starts  "HH:MM" on that date, or "YYYY-MM-DD HH:MM"                     optional, default 00:00
 *   ends    "HH:MM" on that date, or "YYYY-MM-DD HH:MM"                     optional, default 23:59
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
 *   note      short extra line ("Fashion", "New users")
 *   ends      this deal ends earlier or later than the drop
 *   soldOut   true once the app shows it sold out
 *   logo      file name in assets/email/brands/ if it differs from the brand ("amazon-pay")
 *
 * Example
 *   { source: "cred", date: "2026-12-08", deals: [
 *     { brand: "Cinepolis", discount: 29, value: 500 },
 *     { brand: "Amazon Pay", discount: 2, value: 2500 },
 *   ] },
 *   { source: "slice", date: "2026-12-08", ends: "21:00", deals: [
 *     { brand: "Swiggy", discount: 25, cap: 150 },
 *   ] },
 */
window.DAILY_DEALS = {
  updated: "2026-12-07",
  drops: [],
};
