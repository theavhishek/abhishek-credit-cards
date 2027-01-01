/* Axis Bank EDGE Reward Points and EDGE Miles transfer ratios (/calculator/axis-transfer-ratios).
   Source: Axis Bank Travel EDGE "Terms & Conditions for Points/Miles Transfer Program",
   https://traveledge.axis.bank.in/travel/common/termsandcondition, checked 1 Jan 2027
   (ratios from 1 Jan 2027, group limits, minimums, transfer times).
   "was" = the ratio before 1 Jan 2027, only for the two cards Axis revised
   (Magnus for Burgundy and Atlas), from Axis's revision notices and the 1 Dec 2026 terms.
   IndiGo BluChip's older ratio isn't shown: it was listed under an introductory offer.
   "logo" = partner logo in assets/brands/partners/ (from the partner's own site icon
   or its Simple Icons mark); a partner without one shows initials.
   Ratio "a:b" = a EDGE Reward Points / EDGE Miles give b partner miles or points.
   Edit only from Axis Bank's own terms, then run: pnpm build:axis-transfer */
window.AXIS_TRANSFER = {
  checked: "2027-01-01",
  effective: "2027-01-01",
  cards: [
    { key: "mb", name: "Magnus for Burgundy", long: "Magnus for Burgundy", cur: "er", cap: [750000, 150000, 600000], capWas: [1000000, 200000, 800000], revised: true },
    { key: "atl", name: "Atlas", long: "Atlas", cur: "em", cap: [150000, 30000, 120000], revised: true },
    { key: "bp", name: "Burgundy Private", long: "Burgundy Private The One Metal", cur: "er", cap: [1500000, 300000, 1200000] },
    { key: "oly", name: "Olympus", long: "Olympus", cur: "em", cap: [750000, 150000, 600000] },
    { key: "rm", name: "Reserve or Magnus", long: "Reserve and Magnus", cur: "er", cap: [500000, 100000, 400000] },
    { key: "hor", name: "Horizon", long: "Horizon", cur: "em", cap: [500000, 100000, 400000] },
    { key: "spr", name: "Select, Privilege or Rewards", long: "Select, Privilege and Rewards", cur: "er", cap: [500000, 100000, 400000] },
    { key: "iocl", name: "IndianOil Premium", long: "IndianOil Axis Bank Premium", cur: "em", cap: [500000, 100000, 400000] },
    { key: "oth", name: "Other cards incl. debit", long: "Other Axis credit cards and all debit cards", cur: "er", cap: [500000, 100000, 400000] }
  ],
  currency: {
    er: { name: "EDGE Reward Points", short: "points", min: 300 },
    em: { name: "EDGE Miles", short: "EDGE Miles", min: 500 }
  },
  partners: [
    {"id": "accor", "logo": "/assets/brands/partners/accor.webp", "name": "Accor ALL", "of": "Accor hotels", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "aeroplan", "logo": "/assets/brands/partners/aeroplan.webp", "name": "Aeroplan", "of": "Air Canada", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "airindia", "logo": "/assets/brands/partners/airindia.webp", "name": "Air India Maharaja Club", "of": "Air India", "group": "A", "tat": "Up to 5 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "airasia", "logo": "/assets/brands/partners/airasia.webp", "name": "AirAsia rewards", "of": "AirAsia", "group": "B", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "5:1", "oth": "10:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "ba", "logo": "/assets/brands/partners/ba.webp", "name": "British Airways Club", "of": "British Airways", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "cathay", "logo": "/assets/brands/partners/cathay.webp", "name": "Cathay", "of": "Cathay Pacific", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "ethiopian", "logo": "/assets/brands/partners/ethiopian.webp", "name": "Ethiopian ShebaMiles", "of": "Ethiopian Airlines", "group": "A", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "etihad", "logo": "/assets/brands/partners/etihad.webp", "name": "Etihad Guest", "of": "Etihad Airways", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "finnair", "logo": "/assets/brands/partners/finnair.webp", "name": "Finnair Plus", "of": "Finnair", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "flyingblue", "logo": "/assets/brands/partners/flyingblue.webp", "name": "Flying Blue", "of": "Air France and KLM", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "hilton", "logo": "/assets/brands/partners/hilton.webp", "name": "Hilton Honors", "of": "Hilton hotels", "group": "B", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "ihg", "logo": "/assets/brands/partners/ihg.webp", "name": "IHG One Rewards", "of": "IHG hotels", "group": "B", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "indigo", "logo": "/assets/brands/partners/indigo.webp", "name": "IndiGo BluChip", "of": "IndiGo", "group": "B", "tat": "Up to 1 to 2 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "1:1", "hor": "2:1", "iocl": "2:1"}, "wasUnknown": true},
    {"id": "jal", "logo": "/assets/brands/partners/jal.webp", "name": "JAL Mileage Bank", "of": "Japan Airlines", "group": "A", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "milesandmore", "logo": "/assets/brands/partners/milesandmore.webp", "name": "Miles & More", "of": "Lufthansa Group airlines", "group": "B", "tat": "Up to 5 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4"}},
    {"id": "orchid", "logo": "/assets/brands/partners/orchid.webp", "name": "Orchid Rewards", "of": "Hotels", "group": "B", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4"}},
    {"id": "postcard", "name": "The Postcard Sunshine Club", "of": "Hotels", "group": "B", "tat": "Up to 2 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "qantas", "logo": "/assets/brands/partners/qantas.webp", "name": "Qantas Frequent Flyer", "of": "Qantas", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "qatar", "logo": "/assets/brands/partners/qatar.webp", "name": "Qatar Privilege Club", "of": "Qatar Airways", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "radisson", "logo": "/assets/brands/partners/radisson.webp", "name": "Radisson Rewards", "of": "Radisson hotels", "group": "B", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4"}},
    {"id": "krisflyer", "logo": "/assets/brands/partners/krisflyer.webp", "name": "Singapore KrisFlyer", "of": "Singapore Airlines", "group": "A", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "spicejet", "logo": "/assets/brands/partners/spicejet.webp", "name": "SpiceJet SpiceClub", "of": "SpiceJet", "group": "B", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "5:1", "oth": "10:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "thai", "logo": "/assets/brands/partners/thai.webp", "name": "Thai Royal Orchid Plus", "of": "Thai Airways", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "turkish", "logo": "/assets/brands/partners/turkish.webp", "name": "Turkish Miles&Smiles", "of": "Turkish Airlines", "group": "A", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "united", "logo": "/assets/brands/partners/united.webp", "name": "United MileagePlus", "of": "United Airlines", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "vietnam", "logo": "/assets/brands/partners/vietnam.webp", "name": "Vietnam Lotusmiles", "of": "Vietnam Airlines", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "wyndham", "logo": "/assets/brands/partners/wyndham.webp", "name": "Wyndham Rewards", "of": "Wyndham hotels", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}}
  ]
};
