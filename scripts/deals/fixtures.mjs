// SAMPLE data for `pnpm preview:deals` only. These are not real deals and never reach the live site.
// Dates are relative to today so the preview always shows live, upcoming and past drops.
export function sampleDeals(today) {
  const day = (n) => new Date(Date.parse(today + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  return {
    updated: today,
    drops: [
      { source: "cred", date: today, deals: [
        { brand: "Cinepolis", discount: 29, value: 500 },
        { brand: "Domino's", logo: "dominos", discount: 13, value: 1000 },
        { brand: "Tata CLiQ", discount: 13, value: 2000, note: "Fashion" },
        { brand: "Zomato", discount: 5, value: 1000, soldOut: true },
        { brand: "Amazon Pay", discount: 2, value: 2500 },
      ] },
      { source: "slice", date: today, ends: "21:00", deals: [
        { brand: "Swiggy", discount: 25, cap: 150 },
        { brand: "Zepto", flat: 50, min: 299 },
      ] },
      { source: "slice", date: day(1), starts: "12:00", title: "slice Spark weekend drop", deals: [
        { brand: "Uber", discount: 20, cap: 100 },
      ] },
      { source: "cred", date: day(-1), deals: [
        { brand: "Flipkart", discount: 4, value: 3000 },
        { brand: "Urban Company", discount: 4.5, value: 500 },
        { brand: "Starbucks", discount: 10, value: 500 },
      ] },
      { source: "slice", date: day(-1), deals: [{ brand: "Blinkit", discount: 25, cap: 150 }] },
      { source: "cred", date: day(-2), deals: [
        { brand: "Pantaloons", discount: 13, value: 3000 },
        { brand: "Decathlon", discount: 6, value: 1000 },
      ] },
      { source: "cred", date: day(-40), deals: [{ brand: "Yatra", discount: 8, value: 2000 }] },
    ],
  };
}
