import { NextResponse } from "next/server";
import { isLocale, type Locale } from "@/lib/i18n";
import { ensureLivePrices } from "@/lib/pricefeed";
import { getPriceSeries, priceLabel } from "@/lib/prices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lightweight snapshot for the live ticker and chart; refreshes itself. */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("locale");
  const locale: Locale = isLocale(raw) ? raw : "en";

  await ensureLivePrices().catch(() => null);
  const series = await getPriceSeries(30);

  return NextResponse.json(
    {
      ok: true,
      updatedAt: new Date().toISOString(),
      series: series.map((item) => ({
        metric: item.metric,
        label: priceLabel(item.metric, item.label, locale),
        unit: item.unit,
        currency: item.currency,
        region: item.region,
        value: item.latest.value,
        change: item.change,
        changePercent: item.changePercent,
        history: item.history.map((reading) => ({
          value: reading.value,
          date: reading.recordedAt.toISOString().slice(0, 10),
        })),
      })),
    },
    {
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
