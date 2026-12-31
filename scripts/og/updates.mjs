// Link-preview headlines for /updates articles, by slug. Each one is a short
// version of the post for scripts/og/build.mjs: apps print the full title under
// the image, so three short lines read better than the title again.
//
//   title  up to three lines; *stars* colour the key figure
//   sub    one short line
//   set    studio colour (scripts/og/studio/sets/), see build.mjs
//   card   card on the stand: a file in scripts/og/studio/cards/ or
//          assets/hero/marquee/. Only when the post is about that card.
//          Without one, the tile's logo stands there, then the "a." icon.
//   logo   replaces the tile's logo (null: the "a." icon)
//   chip   label at the top left; default is the category and its date
//
// Only use facts that are in the post. A post that isn't listed here still gets
// an image, made from its own title and summary fields (see updateJob).

export const UPDATES = {
  "amazon-pay-gift-card-limits-raised-2026": { title: ["Gift cards:", "*₹50,000*", "a month."], sub: "Amazon raised its limit from ₹30,000.", set: "orange" },
  "amex-membership-rewards-air-india-maharaja-club": { title: ["Amex points", "now fly", "Air India."], sub: "5:2 on Platinum, 3:1 on most other cards.", set: "window" },
  "au-kosmo-kiwi-credit-card-reward-changes-january-2027": { title: ["KOSMO goes", "up to *1%*", "rewards."], sub: "On eligible spends of ₹1,000 or more.", set: "teal", card: "au-kosmo", chip: "Revaluation, from 14 Jan 2027" },
  "axis-magnus-burgundy-atlas-changes-2027": { title: ["Up to *75%*", "fewer miles", "on Atlas."], sub: "Magnus for Burgundy gets cut too.", card: "axis-atlas" },
  "bank-minimum-balance-penalties-fy26": { title: ["Banks took", "*₹7,087 crore*", "from low balances."], sub: "Minimum balance charges in FY26.", set: "piggy" },
  "cibil-premium-subscription-30-percent-off": { title: ["CIBIL Premium,", "a year for", "*₹1,049.50*."], sub: "30% off with a new coupon code.", set: "score", logo: "cibil.webp", chip: "Offer, until 30 Apr 2027" },
  "bobcard-airport-lounge-list-33": { title: ["BOBCARD’s", "lounge list is", "down to *33*."], sub: "Reports say it had 83 before.", set: "lounge" },
  "bobcard-credit-card-changes-january-2027": { title: ["Fewer points,", "new fees at", "BOBCARD."], sub: "Eterna’s milestone jumps to ₹8 lakh." },
  "equitas-credit-card-devaluation-february-2027": { title: ["Equitas cuts", "wait until", "*1 February*."], sub: "The devaluation is postponed, not cancelled." },
  "equitas-savings-account-charges-january-2027": { title: ["Low balance?", "Pay up to", "*₹500*."], sub: "On most Equitas savings accounts, plus GST." },
  "equitas-selfe-diamond-tier-point-value-cut": { title: ["SELFE points", "now worth", "*half*."], sub: "₹0.50 a point at the Diamond tier, was ₹1." },
  "federal-bank-10x-reward-points-offer": { title: ["*10X* points", "on a ₹10,000", "day."], sub: "On Federal Bank credit cards.", set: "blue", card: "federal-celesta", chip: "Offer, 21–31 Dec 2026" },
  "hdfc-bizblack-credit-card-devaluation-december-2026": { title: ["Biz Black", "tax rewards", "cut by *40%*."], sub: "The milestone changes too.", card: "/assets/tools/hdfc-bizblack.webp" },
  "hdfc-credit-cards-against-fixed-deposit-2026": { title: ["*12* HDFC cards", "you can get", "with an FD."], sub: "Regalia Gold needs ₹3,33,333.", set: "blue", card: "hdfc-regalia-gold" },
  "hdfc-rewards-debit-card-payzapp-credit-card-bill-cashback": { title: ["No more *5%*", "back on card", "bills."], sub: "HDFC Rewards Debit Card, via PayZapp." },
  "hdfc-tata-neu-neucoins-manual-claim-november-2026": { title: ["Claim your", "NeuCoins or", "*lose* them."], sub: "They no longer move to Tata Neu on their own.", card: "tata-neu-infinity-hdfc" },
  "hsbc-apple-pay-india-2026": { title: ["HSBC cards", "now work with", "Apple Pay."], sub: "On eligible Visa and Mastercard cards.", set: "shop", card: "hsbc-live-plus" },
  "hsbc-one-account-launch": { title: ["HSBC One is", "here, from", "*₹15 lakh*."], sub: "Or a ₹1.5 lakh salary.", set: "bank" },
  "icici-bank-visa-king-offer-2026": { title: ["Only the top", "*505* spenders", "win."], sub: "ICICI Visa KING offer, from ₹2 lakh.", set: "premiere", chip: "Offer, 1–30 Nov 2026" },
  "icici-credit-card-changes-december-2026": { title: ["ICICI drops", "INOX offers", "and insurance."], sub: "On several cards. Replacements now cost ₹300." },
  "idfc-first-smart-salary-account-cashback-offer": { title: ["Move your", "salary, get", "*5%* back."], sub: "IDFC FIRST debit card, invite only.", set: "burgundy", chip: "Cashback offer" },
  "indigo-amazon-prime-free-fast-forward": { title: ["Prime skips", "the queue on", "IndiGo."], sub: "Free Fast Forward for full Prime members.", set: "blue", chip: "Offer, until 30 Nov 2027" },
  "instinct-ai-whatsapp-india-december-14": { title: ["Instinct AI", "leaves", "WhatsApp."], sub: "In India, from 14 December.", set: "graphite" },
  "indusind-legend-credit-card-new-rewards": { title: ["Legend gets", "*4X* points", "on weekends."], sub: "Plus a ₹500 voucher every quarter.", set: "boutique", card: "indusind-legend", chip: "Revaluation, from 1 Feb 2027" },
  "ixigo-yatra-online-acquisition": { title: ["ixigo is", "buying", "Yatra."], sub: "A deal worth up to ₹1,408 crore.", set: "orange" },
  "kotak-credit-card-changes-january-2027": { title: ["Pay *₹99* to", "redeem your", "own points."], sub: "Kotak’s new year gift, plus GST.", card: "kotak-cashback-plus", chip: "Devaluation, from 10 Jan 2027" },
  "december-2026": { title: ["Everything", "that changed in", "*December*."], sub: "Credit card recap, 2026.", set: "newsroom", logo: null, chip: "Monthly recap" },
  "november-2026": { title: ["Everything", "that changed in", "*November*."], sub: "Credit card recap, 2026.", set: "graphite", logo: null, chip: "Monthly recap" },
  "onecard-festive-bonanza-2026": { title: ["An extra *2.5%*", "back from", "OneCard."], sub: "For selected users only.", set: "diyas", chip: "Offer, 25–31 Oct 2026" },
  "pnb-christmas-bonus-reward-points": { title: ["PNB changed", "its Christmas", "offer midway."], sub: "Needs one ₹10,000 transaction.", set: "christmas" },
  "pnb-credit-card-charges-revised-november-2026": { title: ["PNB adds a", "*₹99* fee to", "redeem points."], sub: "Late fees and utility charges rise too." },
  "pnb-navratri-dussehra-cashback-2026": { title: ["Up to *₹1,500*", "back from", "PNB."], sub: "For 3 transactions of ₹9,999.", set: "diyas", chip: "Offer, 11–20 Oct 2026" },
  "rbl-credit-card-utility-rent-rewards-december-2026": { title: ["Rent and bills", "earn rewards", "again."], sub: "RBL Bank also drops the 1% fee.", set: "house", chip: "Revaluation, from 1 Dec 2026" },
  "rupay-platinum-debit-card-new-benefits": { title: ["*3* new perks on", "RuPay Platinum", "debit cards."], sub: "Apollo, BookMyShow and SonyLIV.", set: "teal", chip: "Revaluation, from 15 Jan 2027" },
  "sbi-card-transport-fuel-fee-december-2026": { title: ["SBI Card adds", "a *1%* fee on fuel", "and transport."], sub: "On big spends in both.", set: "fuel" },
  "slice-s-membership-benefits-price": { title: ["slice S costs", "*₹299*", "a month."], sub: "With a zero forex Visa Signature card.", set: "purple", logo: "slice.webp" },
  "slice-s-premium-membership-zero-forex-visa-card": { title: ["slice S brings", "a *zero forex*", "Visa card."], sub: "And 5x monies on travel.", set: "purple", logo: "slice.webp" },
  "slice-super-card-mitc-changes": { title: ["slice caps", "monies at", "*2 lakh*."], sub: "A month, or 5 lakh with slice S.", set: "purple", logo: "slice.webp", card: "slice-super-card", chip: "Rewards, from 1 Feb 2027" },
  "south-korea-visa-premium-credit-card-itr-exemption": { title: ["Korea visa,", "*no ITR*", "needed."], sub: "For Infinia, Emeralde, Aurum.", set: "hanok", logo: null, chip: "Visa news, from 4 Jan 2027" },
  "standard-chartered-simply-cash-enhanced-credit-card-2026": { title: ["Simply Cash", "is back with", "*1.67%*."], sub: "On most spends, with 16 lounge visits.", set: "teal", card: "sc-simply-cash" },
  "yes-bank-international-refund-charges": { title: ["Refunded?", "You still lose", "*5.31%*."], sub: "YES BANK card, 3.5% forex markup, full refund.", set: "runway", chip: "Devaluation, from 1 Feb 2027" },
};
