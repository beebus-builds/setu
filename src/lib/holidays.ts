/**
 * Calendar data.
 *
 * - German nationwide public holidays are computed for any year.
 * - International observances and Nepal's fixed national days are generated for
 *   any year, so the calendar never runs out.
 * - Nepali lunar festivals follow the published 2026–2027 national list; the desk
 *   confirms later years against the Panchang and can add them in the newsroom.
 */
import type { Locale } from "@/lib/i18n";

export const regions = ["NP", "DE", "INTL"] as const;
export type Region = (typeof regions)[number];

export type EventKind = "HOLIDAY" | "FESTIVAL" | "OBSERVANCE" | "COMMUNITY";

export type SeedEvent = {
  id: string;
  date: string;
  endDate?: string;
  region: Region;
  kind: EventKind;
  titleEn: string;
  titleNe: string;
  titleDe: string;
  noteEn?: string;
  source?: string;
};

export function isRegion(value: unknown): value is Region {
  return typeof value === "string" && (regions as readonly string[]).includes(value);
}

export const regionLabel: Record<Locale, Record<Region, string>> = {
  en: { NP: "Nepal", DE: "Germany", INTL: "International" },
  ne: { NP: "नेपाल", DE: "जर्मनी", INTL: "अन्तर्राष्ट्रिय" },
  de: { NP: "Nepal", DE: "Deutschland", INTL: "International" },
};

export const kindLabel: Record<Locale, Record<EventKind, string>> = {
  en: {
    HOLIDAY: "Public holiday",
    FESTIVAL: "Festival",
    OBSERVANCE: "Observance",
    COMMUNITY: "Community",
  },
  ne: {
    HOLIDAY: "सार्वजनिक बिदा",
    FESTIVAL: "चाडपर्व",
    OBSERVANCE: "स्मरण दिवस",
    COMMUNITY: "सामुदायिक",
  },
  de: {
    HOLIDAY: "Feiertag",
    FESTIVAL: "Fest",
    OBSERVANCE: "Gedenktag",
    COMMUNITY: "Community",
  },
};

type Row = [
  date: string,
  kind: EventKind,
  titleEn: string,
  titleNe: string,
  titleDe: string,
  noteEn?: string,
];

const nepalRows: Row[] = [
  ["2026-12-13", "FESTIVAL", "Udhauli Parva", "उधौली पर्व", "Udhauli Parva", "Kirat festival"],
  ["2026-12-25", "HOLIDAY", "Christmas Day", "क्रिसमस", "Weihnachten"],
  ["2026-12-30", "FESTIVAL", "Tamu Lhosar", "तमु ल्होसार", "Tamu Lhosar", "Gurung New Year"],
  ["2027-01-11", "OBSERVANCE", "Prithvi Jayanti", "पृथ्वी जयन्ती", "Prithvi Jayanti"],
  ["2027-01-15", "FESTIVAL", "Maghe Sankranti", "माघे संक्रान्ति", "Maghe Sankranti", "Harvest festival"],
  ["2027-01-30", "HOLIDAY", "Martyrs’ Day", "सहिद दिवस", "Märtyrertag"],
  ["2027-02-07", "FESTIVAL", "Sonam Losar", "सोनाम ल्होसार", "Sonam Losar", "Tamang New Year"],
  ["2027-02-19", "HOLIDAY", "Democracy Day", "प्रजातन्त्र दिवस", "Tag der Demokratie"],
  ["2027-03-06", "FESTIVAL", "Maha Shivaratri", "महाशिवरात्रि", "Maha Shivaratri"],
  ["2027-03-08", "HOLIDAY", "International Women’s Day", "नारी दिवस", "Internationaler Frauentag"],
  ["2027-03-09", "FESTIVAL", "Gyalpo Lhosar", "ग्याल्पो ल्होसार", "Gyalpo Lhosar", "Sherpa New Year"],
  ["2027-03-10", "HOLIDAY", "Eid al-Fitr", "इद उल फित्र", "Eid al-Fitr", "End of Ramadan"],
  ["2027-03-21", "FESTIVAL", "Holi (Hills)", "फागु पूर्णिमा (पहाड)", "Holi (Bergregion)", "Holi in the hills and Kathmandu"],
  ["2027-03-22", "FESTIVAL", "Holi (Terai)", "फागु पूर्णिमा (तराई)", "Holi (Terai)", "Holi in the Terai"],
  ["2027-04-06", "FESTIVAL", "Ghode Jatra", "घोडेजात्रा", "Ghode Jatra", "Kathmandu Valley"],
  ["2027-04-14", "HOLIDAY", "Nepali New Year", "नयाँ वर्ष", "Nepalesisches Neujahr"],
  ["2027-05-16", "HOLIDAY", "Eid al-Adha", "इद उल अजहा", "Eid al-Adha", "Feast of the Sacrifice"],
  ["2027-05-20", "FESTIVAL", "Buddha Jayanti", "बुद्ध जयन्ती", "Buddha Jayanti", "Birth of the Buddha"],
  ["2027-05-29", "HOLIDAY", "Republic Day", "गणतन्त्र दिवस", "Tag der Republik"],
  ["2027-08-18", "FESTIVAL", "Gai Jatra", "गाईजात्रा", "Gai Jatra", "Kathmandu Valley"],
  ["2027-08-24", "FESTIVAL", "Gaura Festival", "गौरा पर्व", "Gaura-Fest", "Far-west Nepal"],
  ["2027-09-03", "FESTIVAL", "Haritalika Teej", "हरितालिका तीज", "Haritalika Teej", "Women’s festival"],
  ["2027-09-14", "FESTIVAL", "Indra Jatra", "इन्द्रजात्रा", "Indra Jatra", "Kathmandu Valley"],
  ["2027-09-20", "HOLIDAY", "Constitution Day", "संविधान दिवस", "Tag der Verfassung"],
  ["2027-10-06", "FESTIVAL", "Phulpati", "फूलपाती", "Phulpati", "Dashain begins"],
  ["2027-10-08", "FESTIVAL", "Maha Navami", "महानवमी", "Maha Navami", "Dashain"],
  ["2027-10-09", "FESTIVAL", "Maha Ashtami", "महाअष्टमी", "Maha Ashtami", "Dashain"],
  ["2027-10-10", "FESTIVAL", "Vijaya Dashami", "विजया दशमी", "Vijaya Dashami", "Dashain"],
  ["2027-10-29", "FESTIVAL", "Laxmi Puja", "लक्ष्मी पूजा", "Laxmi Puja", "Tihar"],
  ["2027-10-30", "FESTIVAL", "Gobardhan Puja", "गोवर्धन पूजा", "Gobardhan Puja", "Tihar"],
  ["2027-10-31", "FESTIVAL", "Bhai Tika", "भाईटीका", "Bhai Tika", "Tihar"],
  ["2027-11-04", "FESTIVAL", "Chhath Puja", "छठ पूजा", "Chhath Puja", "Terai"],
  ["2027-11-13", "HOLIDAY", "Guru Nanak Jayanti", "गुरु नानक जयन्ती", "Guru Nanak Jayanti"],
  ["2027-12-13", "FESTIVAL", "Udhauli Parva", "उधौली पर्व", "Udhauli Parva", "Kirat festival"],
  ["2027-12-25", "HOLIDAY", "Christmas Day", "क्रिसमस", "Weihnachten"],
  ["2027-12-30", "FESTIVAL", "Tamu Lhosar", "तमु ल्होसार", "Tamu Lhosar", "Gurung New Year"],
];

/** Fixed international observances that recur every year. */
const internationalFixed: Array<[month: number, day: number, titleEn: string, titleNe: string, titleDe: string]> = [
  [1, 1, "New Year’s Day", "नयाँ वर्ष", "Neujahr"],
  [3, 8, "International Women’s Day", "अन्तर्राष्ट्रिय नारी दिवस", "Internationaler Frauentag"],
  [3, 21, "World Poetry Day", "विश्व कविता दिवस", "Welttag der Poesie"],
  [3, 22, "World Water Day", "विश्व जल दिवस", "Weltwassertag"],
  [4, 7, "World Health Day", "विश्व स्वास्थ्य दिवस", "Weltgesundheitstag"],
  [4, 22, "Earth Day", "पृथ्वी दिवस", "Tag der Erde"],
  [5, 1, "International Labour Day", "अन्तर्राष्ट्रिय मजदुर दिवस", "Tag der Arbeit"],
  [5, 3, "World Press Freedom Day", "विश्व प्रेस स्वतन्त्रता दिवस", "Tag der Pressefreiheit"],
  [6, 5, "World Environment Day", "विश्व वातावरण दिवस", "Weltumwelttag"],
  [6, 20, "World Refugee Day", "विश्व शरणार्थी दिवस", "Weltflüchtlingstag"],
  [6, 21, "International Yoga Day", "अन्तर्राष्ट्रिय योग दिवस", "Internationaler Tag des Yoga"],
  [9, 8, "International Literacy Day", "अन्तर्राष्ट्रिय साक्षरता दिवस", "Weltalphabetisierungstag"],
  [9, 21, "International Day of Peace", "अन्तर्राष्ट्रिय शान्ति दिवस", "Weltfriedenstag"],
  [10, 10, "World Mental Health Day", "विश्व मानसिक स्वास्थ्य दिवस", "Welttag der seelischen Gesundheit"],
  [10, 24, "United Nations Day", "संयुक्त राष्ट्र दिवस", "Tag der Vereinten Nationen"],
  [11, 14, "World Diabetes Day", "विश्व मधुमेह दिवस", "Weltdiabetestag"],
  [12, 10, "Human Rights Day", "मानव अधिकार दिवस", "Tag der Menschenrechte"],
  [12, 18, "International Migrants Day", "अन्तर्राष्ट्रिय आप्रवासी दिवस", "Internationaler Tag der Migranten"],
  [12, 25, "Christmas Day", "क्रिसमस", "Weihnachten"],
];

/** Nepal's fixed national days (Gregorian approximation; lunar dates are desk-confirmed). */
const nepalFixed: Array<[month: number, day: number, kind: EventKind, titleEn: string, titleNe: string, titleDe: string, noteEn?: string]> = [
  [1, 11, "OBSERVANCE", "Prithvi Jayanti", "पृथ्वी जयन्ती", "Prithvi Jayanti"],
  [1, 30, "HOLIDAY", "Martyrs’ Day", "सहिद दिवस", "Märtyrertag"],
  [2, 19, "HOLIDAY", "Democracy Day", "प्रजातन्त्र दिवस", "Tag der Demokratie"],
  [3, 8, "HOLIDAY", "International Women’s Day", "नारी दिवस", "Internationaler Frauentag"],
  [4, 14, "HOLIDAY", "Nepali New Year", "नयाँ वर्ष", "Nepalesisches Neujahr", "Baisakh 1 in the Bikram Sambat calendar"],
  [5, 1, "HOLIDAY", "Labour Day", "मजदुर दिवस", "Tag der Arbeit"],
  [5, 29, "HOLIDAY", "Republic Day", "गणतन्त्र दिवस", "Tag der Republik", "Jestha 15 in the Bikram Sambat calendar"],
  [9, 20, "HOLIDAY", "Constitution Day", "संविधान दिवस", "Tag der Verfassung", "Asoj 3 in the Bikram Sambat calendar"],
  [12, 25, "HOLIDAY", "Christmas Day", "क्रिसमस", "Weihnachten"],
];

function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function fromRows(region: Region, rows: Row[]): SeedEvent[] {
  const source =
    region === "NP"
      ? "Nepal national holiday list; lunar dates confirmed against the Panchang"
      : undefined;

  return rows.map(([date, kind, titleEn, titleNe, titleDe, noteEn]) => ({
    id: `${region}-${date}-${slug(titleEn)}`,
    date,
    region,
    kind,
    titleEn,
    titleNe,
    titleDe,
    noteEn,
    source,
  }));
}

/** Anonymous Gregorian algorithm. */
function easterSunday(year: number) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function iso(date: Date) {
  return date.toISOString().slice(0, 10);
}

function germanEventsForYear(year: number): SeedEvent[] {
  const easter = easterSunday(year);
  const addDays = (base: Date, days: number) => {
    const copy = new Date(base);
    copy.setUTCDate(copy.getUTCDate() + days);
    return iso(copy);
  };

  const rows: Row[] = [
    [`${year}-01-01`, "HOLIDAY", "New Year’s Day", "नयाँ वर्ष", "Neujahr"],
    [
      addDays(easter, -2),
      "HOLIDAY",
      "Good Friday",
      "गुड फ्राइडे",
      "Karfreitag",
    ],
    [addDays(easter, 1), "HOLIDAY", "Easter Monday", "इस्टर सोमबार", "Ostermontag"],
    [`${year}-05-01`, "HOLIDAY", "Labour Day", "मजदुर दिवस", "Tag der Arbeit"],
    [
      addDays(easter, 39),
      "HOLIDAY",
      "Ascension Day",
      "आरोहण दिवस",
      "Christi Himmelfahrt",
    ],
    [addDays(easter, 50), "HOLIDAY", "Whit Monday", "व्हिट सोमबार", "Pfingstmontag"],
    [`${year}-10-03`, "HOLIDAY", "German Unity Day", "जर्मन एकता दिवस", "Tag der Deutschen Einheit"],
    [`${year}-12-25`, "HOLIDAY", "Christmas Day", "क्रिसमस", "1. Weihnachtstag"],
    [`${year}-12-26`, "HOLIDAY", "St Stephen’s Day", "दोस्रो क्रिसमस", "2. Weihnachtstag"],
    [
      `${year}-03-08`,
      "OBSERVANCE",
      "International Women’s Day",
      "अन्तर्राष्ट्रिय नारी दिवस",
      "Internationaler Frauentag",
      "Public holiday in Berlin only",
    ],
  ];

  return rows.map(([date, kind, titleEn, titleNe, titleDe, noteEn]) => ({
    id: `DE-${date}-${slug(titleEn)}`,
    date,
    region: "DE",
    kind,
    titleEn,
    titleNe,
    titleDe,
    noteEn,
    source: "Nationwide public holidays; regional holidays vary by state",
  }));
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function internationalEventsForYear(year: number): SeedEvent[] {
  return internationalFixed.map(([month, day, titleEn, titleNe, titleDe]) => {
    const date = `${year}-${pad(month)}-${pad(day)}`;
    return {
      id: `INTL-${date}-${slug(titleEn)}`,
      date,
      region: "INTL",
      kind: "OBSERVANCE",
      titleEn,
      titleNe,
      titleDe,
      source: "United Nations and international observances",
    };
  });
}

function nepalFixedEventsForYear(year: number): SeedEvent[] {
  return nepalFixed.map(([month, day, kind, titleEn, titleNe, titleDe, noteEn]) => {
    const date = `${year}-${pad(month)}-${pad(day)}`;
    return {
      id: `NP-${date}-${slug(titleEn)}`,
      date,
      region: "NP",
      kind,
      titleEn,
      titleNe,
      titleDe,
      noteEn,
      source: "Nepal national calendar; lunar dates are confirmed against the Panchang",
    };
  });
}

/**
 * Events for a date range. German and international dates are generated for any
 * year, so the calendar keeps working indefinitely; Nepal's published lunar list
 * covers 2026–2027 and the desk extends it in the newsroom.
 */
export function seedEvents(start: Date, end: Date): SeedEvent[] {
  const byId = new Map<string, SeedEvent>();
  const add = (events: SeedEvent[]) => {
    const from = iso(start);
    const to = iso(end);
    for (const event of events) {
      if (event.date < from || event.date > to) continue;
      if (!byId.has(event.id)) byId.set(event.id, event);
    }
  };

  add(fromRows("NP", nepalRows));

  for (let year = start.getUTCFullYear(); year <= end.getUTCFullYear(); year += 1) {
    add(germanEventsForYear(year));
    add(nepalFixedEventsForYear(year));
    add(internationalEventsForYear(year));
  }

  return [...byId.values()].sort((a, b) => a.date.localeCompare(b.date));
}

const monthNames: Record<Locale, string[]> = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  ne: ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"],
  de: ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"],
};

export function monthName(month: number, locale: Locale) {
  return monthNames[locale][month] ?? "";
}
