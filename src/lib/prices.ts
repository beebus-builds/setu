import type { PricePoint } from "@prisma/client";
import { db } from "@/lib/db";
import type { Locale } from "@/lib/i18n";

export type PriceReading = {
  value: number;
  recordedAt: Date;
  source: string | null;
};

export type PriceSeries = {
  metric: string;
  label: string;
  unit: string;
  currency: string;
  region: string;
  latest: PriceReading;
  previous: PriceReading | null;
  change: number;
  changePercent: number;
  history: PriceReading[];
};

function toReading(point: PricePoint): PriceReading {
  return { value: point.value, recordedAt: point.recordedAt, source: point.source };
}

/* --------------------------- global metric labels --------------------------- */
/** Localized labels for auto-fed metrics; manual newsroom metrics keep their DB label. */
export const METRIC_LABELS: Record<string, Record<Locale, string>> = {
  "gold-usd": { en: "Gold", ne: "सुन", de: "Gold" },
  "silver-usd": { en: "Silver", ne: "चाँदी", de: "Silber" },
  "brent-usd": { en: "Brent crude oil", ne: "ब्रेन्ट क्रूड तेल", de: "Brent-Öl" },
  "wti-usd": { en: "WTI crude oil", ne: "WTI कच्चा तेल", de: "WTI-Rohöl" },
  "natgas-usd": { en: "Natural gas (Henry Hub)", ne: "प्राकृतिक ग्यास", de: "Erdgas (Henry Hub)" },
  "copper-usd": { en: "Copper", ne: "तामा", de: "Kupfer" },
  "btc-usd": { en: "Bitcoin", ne: "बिटकॉइन", de: "Bitcoin" },
  "eth-usd": { en: "Ethereum", ne: "इथेरियम", de: "Ethereum" },
  "eur-usd": { en: "Euro / US dollar", ne: "युरो / अमेरिकी डलर", de: "Euro / US-Dollar" },
  "gbp-usd": { en: "British pound / US dollar", ne: "ब्रिटिस पाउन्ड / अमेरिकी डलर", de: "Britisches Pfund / US-Dollar" },
  "usd-jpy": { en: "US dollar / Japanese yen", ne: "अमेरिकी डलर / जापानी येन", de: "US-Dollar / Japanischer Yen" },
  "usd-chf": { en: "US dollar / Swiss franc", ne: "अमेरिकी डलर / स्विस फ्रान्क", de: "US-Dollar / Schweizer Franken" },
  "usd-inr": { en: "US dollar / Indian rupee", ne: "अमेरिकी डलर / भारतीय रुपैयाँ", de: "US-Dollar / Indische Rupie" },
  "usd-cny": { en: "US dollar / Chinese yuan", ne: "अमेरिकी डलर / चिनियाँ युआन", de: "US-Dollar / Chinesischer Yuan" },
  "usd-npr": { en: "US dollar → Nepali rupee", ne: "अमेरिकी डलर → नेपाली रुपैयाँ", de: "US-Dollar → Nepalesische Rupie" },
  "eur-npr": { en: "Euro → Nepali rupee", ne: "युरो → नेपाली रुपैयाँ", de: "Euro → Nepalesische Rupie" },
  "gbp-npr": { en: "British pound → Nepali rupee", ne: "ब्रिटिस पाउन्ड → नेपाली रुपैयाँ", de: "Britisches Pfund → Nepalesische Rupie" },
  sp500: { en: "S&P 500 (US)", ne: "एस एन्ड पी ५०० (अमेरिका)", de: "S&P 500 (USA)" },
  nasdaq: { en: "Nasdaq Composite (US)", ne: "न्यासड्याक (अमेरिका)", de: "Nasdaq Composite (USA)" },
  dow: { en: "Dow Jones (US)", ne: "डाउ जोन्स (अमेरिका)", de: "Dow Jones (USA)" },
  dax: { en: "DAX (Germany)", ne: "DAX (जर्मनी)", de: "DAX (Deutschland)" },
  ftse: { en: "FTSE 100 (UK)", ne: "FTSE १०० (बेलायत)", de: "FTSE 100 (UK)" },
  nikkei: { en: "Nikkei 225 (Japan)", ne: "निक्केई २२५ (जापान)", de: "Nikkei 225 (Japan)" },
  "hang-seng": { en: "Hang Seng (Hong Kong)", ne: "ह्याङ सेङ (हङकङ)", de: "Hang Seng (Hongkong)" },
  nifty: { en: "NIFTY 50 (India)", ne: "निफ्टी ५० (भारत)", de: "NIFTY 50 (Indien)" },
};

export function priceLabel(metric: string, fallback: string, locale: Locale) {
  return METRIC_LABELS[metric]?.[locale] ?? fallback;
}

/* ------------------------------- page groups ------------------------------ */
/** World first: global benchmarks, then currencies and indices; Nepal/Germany
 *  fuel readings remain as local desks, not the whole page. */
export type PriceGroupId = "world" | "currencies" | "indices" | "nepal" | "germany";

export const PRICE_GROUPS: { id: PriceGroupId; metrics: string[] }[] = [
  {
    id: "world",
    metrics: ["gold-usd", "silver-usd", "brent-usd", "wti-usd", "natgas-usd", "copper-usd", "btc-usd", "eth-usd"],
  },
  {
    id: "currencies",
    metrics: ["eur-usd", "gbp-usd", "usd-jpy", "usd-chf", "usd-inr", "usd-cny", "usd-npr", "eur-npr", "gbp-npr", "remittance-fee"],
  },
  {
    id: "indices",
    metrics: ["sp500", "nasdaq", "dow", "dax", "ftse", "nikkei", "hang-seng", "nifty"],
  },
  { id: "nepal", metrics: ["petrol-kathmandu", "diesel-kathmandu"] },
  { id: "germany", metrics: ["berlin-petrol", "berlin-diesel"] },
];

export function priceGroupOf(metric: string, region: string): PriceGroupId {
  const hit = PRICE_GROUPS.find((group) => group.metrics.includes(metric));
  if (hit) return hit.id;
  if (region === "NP") return "nepal";
  if (region === "DE") return "germany";
  return "world";
}

/**
 * Latest reading plus a small history for each metric. A window query keeps the
 * page fast and complete no matter how many years of history accumulate: each
 * metric contributes at most `historyPoints` rows.
 */
export async function getPriceSeries(historyPoints = 8): Promise<PriceSeries[]> {
  const rows = await db.$queryRaw<PricePoint[]>`
    SELECT * FROM (
      SELECT *, ROW_NUMBER() OVER (PARTITION BY "metric" ORDER BY "recordedAt" DESC) AS rn
      FROM "PricePoint"
    ) AS ranked
    WHERE rn <= ${historyPoints}
    ORDER BY "metric" ASC, "recordedAt" DESC
  `;

  const grouped = new Map<string, PricePoint[]>();
  for (const row of rows) {
    const list = grouped.get(row.metric) ?? [];
    if (list.length < historyPoints) list.push(row);
    grouped.set(row.metric, list);
  }

  const series: PriceSeries[] = [];
  for (const points of grouped.values()) {
    const latestPoint = points[0];
    if (!latestPoint) continue;
    const previousPoint = points[1] ?? null;
    const change = previousPoint ? latestPoint.value - previousPoint.value : 0;
    const changePercent =
      previousPoint && previousPoint.value !== 0
        ? (change / previousPoint.value) * 100
        : 0;

    series.push({
      metric: latestPoint.metric,
      label: latestPoint.label,
      unit: latestPoint.unit,
      currency: latestPoint.currency,
      region: latestPoint.region,
      latest: toReading(latestPoint),
      previous: previousPoint ? toReading(previousPoint) : null,
      change,
      changePercent,
      history: [...points].reverse().map(toReading),
    });
  }

  const groupOrder = new Map(PRICE_GROUPS.map((group, index) => [group.id, index]));
  return series.sort(
    (a, b) =>
      (groupOrder.get(priceGroupOf(a.metric, a.region)) ?? 9) -
        (groupOrder.get(priceGroupOf(b.metric, b.region)) ?? 9) ||
      a.label.localeCompare(b.label),
  );
}

export async function getLatestPrice(metric: string) {
  return db.pricePoint.findFirst({
    where: { metric },
    orderBy: { recordedAt: "desc" },
  });
}

export function formatPriceValue(value: number, currency: string, locale: Locale) {
  const abs = Math.abs(value);
  const digits =
    abs >= 10000 ? 0 : abs >= 100 ? (currency === "NPR" ? 1 : 2) : abs >= 1 ? 2 : 4;
  const formatted =
    locale === "ne"
      ? new Intl.NumberFormat("ne-NP", {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }).format(value)
      : new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-GB", {
          minimumFractionDigits: digits,
          maximumFractionDigits: digits,
        }).format(value);

  return `${formatted} ${currency}`;
}

export function priceFontClass(region: string) {
  return region === "INTL" ? "text-ink" : region === "DE" ? "text-jade" : "text-accent";
}
