/* Axis Bank EDGE Reward Points and EDGE Miles transfer ratios (/tools/axis-transfer-ratios).
   Source: Axis Bank Travel EDGE "Terms & Conditions for Points/Miles Transfer Program",
   https://traveledge.axis.bank.in/travel/common/termsandcondition, checked 1 Jan 2027
   (ratios from 1 Jan 2027, group limits, minimums, transfer times).
   "was" = the ratio before 1 Jan 2027, only for the two cards Axis revised
   (Magnus for Burgundy and Atlas), from Axis's revision notices and the 1 Dec 2026 terms.
   IndiGo BluChip's older ratio isn't shown: it was listed under an introductory offer.
   Ratio "a:b" = a EDGE Reward Points / EDGE Miles give b partner miles or points.
   Edit only from Axis Bank's own terms, then run: pnpm build:axis-transfer */
window.AXIS_TRANSFER = {
  checked: "2027-01-01",
  effective: "2027-01-01",
  cards: [
    { key: "bp", name: "Burgundy Private", long: "Burgundy Private The One Metal", cur: "er", cap: [1500000, 300000, 1200000] },
    { key: "mb", name: "Magnus for Burgundy", long: "Magnus for Burgundy", cur: "er", cap: [750000, 150000, 600000], capWas: [1000000, 200000, 800000], revised: true },
    { key: "rm", name: "Reserve or Magnus", long: "Reserve and Magnus", cur: "er", cap: [500000, 100000, 400000] },
    { key: "spr", name: "Select, Privilege or Rewards", long: "Select, Privilege and Rewards", cur: "er", cap: [500000, 100000, 400000] },
    { key: "oth", name: "Other cards incl. debit", long: "Other Axis credit cards and all debit cards", cur: "er", cap: [500000, 100000, 400000] },
    { key: "oly", name: "Olympus", long: "Olympus", cur: "em", cap: [750000, 150000, 600000] },
    { key: "atl", name: "Atlas", long: "Atlas", cur: "em", cap: [150000, 30000, 120000], revised: true },
    { key: "hor", name: "Horizon", long: "Horizon", cur: "em", cap: [500000, 100000, 400000] },
    { key: "iocl", name: "IndianOil Premium", long: "IndianOil Axis Bank Premium", cur: "em", cap: [500000, 100000, 400000] }
  ],
  currency: {
    er: { name: "EDGE Reward Points", short: "points", min: 300 },
    em: { name: "EDGE Miles", short: "EDGE Miles", min: 500 }
  },
  partners: [
    {"id": "accor", "name": "Accor ALL", "of": "Accor hotels", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "aeroplan", "name": "Aeroplan", "of": "Air Canada", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "flyingblue", "name": "Flying Blue", "of": "Air France and KLM", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "airindia", "name": "Air India Maharaja Club", "of": "Air India", "group": "A", "tat": "Up to 5 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "ba", "name": "British Airways Club", "of": "British Airways", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "cathay", "name": "Cathay", "of": "Cathay Pacific", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "ethiopian", "name": "Ethiopian ShebaMiles", "of": "Ethiopian Airlines", "group": "A", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "etihad", "name": "Etihad Guest", "of": "Etihad Airways", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "finnair", "name": "Finnair Plus", "of": "Finnair", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "jal", "name": "JAL Mileage Bank", "of": "Japan Airlines", "group": "A", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "qantas", "name": "Qantas Frequent Flyer", "of": "Qantas", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "qatar", "name": "Qatar Privilege Club", "of": "Qatar Airways", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "krisflyer", "name": "Singapore KrisFlyer", "of": "Singapore Airlines", "group": "A", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "thai", "name": "Thai Royal Orchid Plus", "of": "Thai Airways", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "turkish", "name": "Turkish Miles&Smiles", "of": "Turkish Airlines", "group": "A", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "united", "name": "United MileagePlus", "of": "United Airlines", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "vietnam", "name": "Vietnam Lotusmiles", "of": "Vietnam Airlines", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "2:1", "hor": "2:1", "iocl": "2:1"}},
    {"id": "wyndham", "name": "Wyndham Rewards", "of": "Wyndham hotels", "group": "A", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:2", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "2:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "airasia", "name": "AirAsia rewards", "of": "AirAsia", "group": "B", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "5:1", "oth": "10:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "hilton", "name": "Hilton Honors", "of": "Hilton hotels", "group": "B", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "ihg", "name": "IHG One Rewards", "of": "IHG hotels", "group": "B", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "indigo", "name": "IndiGo BluChip", "of": "IndiGo", "group": "B", "tat": "Up to 1 to 2 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:1", "spr": "10:1", "oth": "10:1", "oly": "1:2", "atl": "1:1", "hor": "2:1", "iocl": "2:1"}, "wasUnknown": true},
    {"id": "milesandmore", "name": "Miles & More", "of": "Lufthansa Group airlines", "group": "B", "tat": "Up to 5 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4"}},
    {"id": "orchid", "name": "Orchid Rewards", "of": "Hotels", "group": "B", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4"}},
    {"id": "postcard", "name": "The Postcard Sunshine Club", "of": "Hotels", "group": "B", "tat": "Up to 2 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}},
    {"id": "radisson", "name": "Radisson Rewards", "of": "Radisson hotels", "group": "B", "tat": "Up to 1 working day", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "10:1", "oth": "20:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4"}},
    {"id": "spicejet", "name": "SpiceJet SpiceClub", "of": "SpiceJet", "group": "B", "tat": "Up to 10 working days", "r": {"bp": "5:4", "mb": "5:3", "rm": "5:2", "spr": "5:1", "oth": "10:1", "oly": "1:4", "atl": "1:1", "hor": "1:1", "iocl": "2:1"}, "was": {"mb": "5:4", "atl": "1:2"}}
  ]
};
