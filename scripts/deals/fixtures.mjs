// SAMPLE data for `pnpm preview:deals` and the tests only. These are not real deals and never reach the live site.
// Dates are relative to today so the preview always shows live, upcoming and past drops.
export function sampleDeals(today) {
  const day = (n) => new Date(Date.parse(today + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  return {
    updated: today,
    drops: [
      { source: "cred", date: today, deals: [
        { brand: "Cinepolis", discount: 29, value: 500, validity: "6 months" },
        { brand: "Domino's", discount: 13, value: 1000 },
        { brand: "Myntra", discount: 9, value: 2000, limit: "1 per user" },
        { brand: "Tata CLiQ", discount: 13, value: 2000 },
        { brand: "Zomato", discount: 5, value: 1000, soldOut: true },
        { brand: "MakeMyTrip", discount: 7, value: 5000, use: "Flights and hotels" },
        { brand: "Amazon Pay", discount: 2, value: 2500 },
      ] },
      { source: "slice", date: day(-2), deals: [
        { brand: "Swiggy", discount: 25, cap: 150, limit: "Once a day" },
        { brand: "Zepto", flat: 50, min: 299 },
        { brand: "BookMyShow", discount: 20, cap: 200 },
        { brand: "Uber", discount: 10, cap: 75, ends: day(1) + " 23:59" },
      ] },
      { source: "cred", date: day(1), deals: [{ brand: "Starbucks", discount: 15, value: 500 }] },
      { source: "cred", date: day(-1), deals: [
        { brand: "Flipkart", discount: 4, value: 3000 },
        { brand: "Urban Company", discount: 4.5, value: 500 },
        { brand: "Nykaa", discount: 10, value: 1000 },
      ] },
      { source: "slice", date: day(-9), deals: [{ brand: "Blinkit", discount: 25, cap: 150 }, { brand: "KFC", flat: 75, min: 399 }] },
      { source: "cred", date: day(-2), deals: [
        { brand: "Pantaloons", discount: 13, value: 3000 },
        { brand: "Decathlon", discount: 6, value: 1000 },
      ] },
      { source: "cred", date: day(-40), deals: [{ brand: "Yatra", discount: 8, value: 2000 }] },
    ],
  };
}
