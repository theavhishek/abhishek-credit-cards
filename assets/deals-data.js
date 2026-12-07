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
 *             134 brands have an official app icon there; a new brand needs one added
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
  updated: "2026-12-08",
  drops: [
    // CRED Deal of the Day (gift cards). Source: Abhishek's CRED deal posts, 2026.
    { source: "cred", date: "2026-11-15", deals: [
      { brand: "Flipkart", discount: 3.5, value: 3000 },
      { brand: "Apple", discount: 5, value: 1500 },
      { brand: "Uber", discount: 5.5, value: 1500 },
      { brand: "Myntra", discount: 4, value: 2000 },
      { brand: "Amazon Pay", discount: 1.75, value: 2500 },
      { brand: "AJIO", discount: 7.5, value: 3000 },
      { brand: "Croma", discount: 3, value: 2000 },
      { brand: "Domino's", discount: 18, value: 1000 },
    ] },
    { source: "cred", date: "2026-12-05", deals: [
      { brand: "Flipkart", discount: 3.5, value: 4000 },
      { brand: "Amazon Shopping Voucher", discount: 3, value: 2500 },
      { brand: "Goibibo Hotel", discount: 16.5, value: 5000 },
      { brand: "cult.fit", discount: 9, value: 5000 },
      { brand: "IKEA", discount: 7, value: 5000 },
      { brand: "Decathlon", discount: 6, value: 2000 },
      { brand: "Indriya Gold Jewellery", discount: 3.25, value: 5000 },
    ] },
    { source: "cred", date: "2026-12-07", deals: [
      { brand: "Flipkart", discount: 3.5, value: 4000 },
      { brand: "Amazon Pay", discount: 1, value: 2500 },
      { brand: "Amazon Shopping Voucher", discount: 3, value: 2500 },
      { brand: "Starbucks", discount: 15, value: 250 },
      { brand: "Nykaa", discount: 6.5, value: 2000 },
      { brand: "Uber", discount: 5.5, value: 2000 },
      { brand: "Reliance Smart Bazaar", discount: 3.5, value: 5000 },
      { brand: "Blinkit", discount: 3, value: 1000 },
    ] },
    { source: "cred", date: "2026-12-08", deals: [
      { brand: "Flipkart", discount: 3.5, value: 4000 },
      { brand: "Cinépolis", discount: 27, value: 1000 },
      { brand: "Tata CLiQ Fashion", discount: 9, value: 3000 },
      { brand: "AJIO", discount: 7.5, value: 3000 },
      { brand: "MakeMyTrip", discount: 7.5, value: 5000 },
      { brand: "Amazon Pay", discount: 1, value: 2500 },
      { brand: "Subway", discount: 14, value: 500 },
      { brand: "Zomato", discount: 4.5, value: 1000 },
    ] },

    // slice Spark (cashback, weekly). Source: Abhishek's slice Spark posters.
    { source: "slice", date: "2026-11-20", note: "Pay via slice UPI with your slice credit card", deals: [
      { brand: "District", discount: 30, cap: 300, min: 399, use: "Movies only", limit: "Valid once" },
      { brand: "Swiggy Instamart", flat: 50, min: 399, limit: "Valid once" },
      { brand: "Nykaa Fashion", flat: 300, min: 1499, use: "App purchases only", limit: "Valid once" },
      { brand: "ixigo", discount: 10, cap: 1000, min: 2999, use: "Flights and hotels, full payment and Pay in 3", limit: "Valid once" },
      { brand: "Mobile recharge", cat: "bills", flat: 75, min: 499, use: "Jio, Airtel and Vi prepaid, by credit card in slice Recharge & bills", limit: "Valid once" },
    ] },
    { source: "slice", date: "2026-11-27", deals: [
      { brand: "Airbnb", discount: 20, cap: 1000, min: 2499, use: "Online bookings" },
      { brand: "bigbasket", discount: 20, cap: 75, min: 249, use: "Online" },
      { brand: "Nykaa", discount: 20, cap: 400, min: 799, use: "Online on Nykaa Beauty" },
      { brand: "Snitch", flat: 250, min: 999, use: "Online and offline" },
    ] },
    { source: "slice", date: "2026-12-04", note: "Pay via slice UPI with your slice credit card", deals: [
      { brand: "The House of Rare", flat: 250, min: 999, use: "Online only", limit: "Valid once" },
      { brand: "District by Zomato", flat: 250, min: 1499, use: "District Dining only", limit: "Valid once" },
      { brand: "Zepto", discount: 10, cap: 75, min: 249, limit: "Valid once" },
      { brand: "redBus", flat: 250, min: 999, use: "Bus and train bookings only", limit: "Valid once" },
      { brand: "Apollo 24|7", discount: 30, cap: 100, min: 149, use: "Online only", limit: "Valid once" },
    ] },
  ],
};
