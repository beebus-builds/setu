import Link from "next/link";
import { getDictionary } from "@/i18n/dictionaries";
import { formatPriceValue, getPriceSeries } from "@/lib/prices";
import type { Locale } from "@/lib/i18n";
import { htmlLang } from "@/lib/i18n";

const TICKER_METRICS = [
  { metric: "gold-usd", short: "Gold" },
  { metric: "brent-usd", short: "Brent" },
  { metric: "btc-usd", short: "BTC" },
  { metric: "eur-npr", short: "EUR/NPR" },
  { metric: "sp500", short: "S&P 500" },
] as const;

/**
 * Markets strip under the masthead. Server-rendered from the same PricePoint
 * readings as /prices; renders nothing until the feed has data, so it is never
 * a decorative empty band.
 */
export default async function MarketTicker({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const series = await getPriceSeries(2).catch(() => []);
  const items = TICKER_METRICS.map((entry) => ({
    ...entry,
    data: series.find((item) => item.metric === entry.metric),
  })).filter((entry) => entry.data);

  if (items.length === 0) return null;

  return (
    <div className="border-b border-line bg-paper-deep/50">
      <div className="wrap no-scrollbar flex items-center gap-6 overflow-x-auto whitespace-nowrap py-1.5 font-sans text-[11px] tabular-nums">
        <span className="shrink-0 font-semibold uppercase tracking-[0.16em] text-muted">
          {dict.prices.live}
        </span>
        {items.map(({ metric, short, data }) => {
          const up = (data?.changePercent ?? 0) >= 0;
          return (
            <span key={metric} className="flex shrink-0 items-baseline gap-1.5">
              <span className="uppercase tracking-[0.08em] text-muted">{short}</span>
              <span className="font-medium text-ink">
                {data ? formatPriceValue(data.latest.value, data.currency, locale) : ""}
              </span>
              <span className={up ? "text-jade" : "text-accent"}>
                {up ? "▲" : "▼"}{" "}
                {new Intl.NumberFormat(htmlLang[locale], {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).format(Math.abs(data?.changePercent ?? 0))}
                %
              </span>
            </span>
          );
        })}
        <Link
          href={`/${locale}/prices`}
          className="ml-auto shrink-0 uppercase tracking-[0.12em] text-accent transition hover:text-accent-dark"
        >
          {dict.prices.title} →
        </Link>
      </div>
    </div>
  );
}
