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

/**
 * Latest reading plus a small history for each metric. Everything is fetched in
 * one query so the price page stays fast even with years of readings.
 */
export async function getPriceSeries(historyPoints = 8): Promise<PriceSeries[]> {
  const rows = await db.pricePoint.findMany({
    orderBy: [{ metric: "asc" }, { recordedAt: "desc" }],
    take: 600,
  });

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

  const regionOrder: Record<string, number> = { NP: 0, DE: 1, INTL: 2 };
  return series.sort(
    (a, b) =>
      (regionOrder[a.region] ?? 9) - (regionOrder[b.region] ?? 9) ||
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
  const digits = currency === "NPR" ? (value < 10 ? 4 : 1) : 2;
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
