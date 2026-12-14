import Link from "next/link";
import { getDictionary } from "@/i18n/dictionaries";
import { formatPriceValue, getPriceSeries } from "@/lib/prices";
import { priceLabel } from "@/lib/prices";
import type { Locale } from "@/lib/i18n";

const TICKER_METRICS = [
  { metric: "gold-usd", short: "Gold" },
  { metric: "brent-usd", short: "Brent" },
  { metric: "btc-usd", short: "BTC" },
  { metric: "eur-npr", short: "EUR→NPR" },
  { metric: "sp500", short: "S&P 500" },
] as const;

/**
 * Live global-markets strip under the masthead (homepage signature element).
 * Server-rendered from the same PricePoint readings as /prices; renders
 * nothing until the feed has data.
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
    <div className="bg-ink text-paper">
      <div className="wrap flex items-center gap-6 overflow-x-auto whitespace-nowrap py-2 font-sans text-[11px] tabular-nums [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="flex shrink-0 items-center gap-1.5 font-extrabold uppercase tracking-[0.2em] text-paper/50">
          <span className="h-1.5 w-1.5 rounded-full bg-accent motion-safe:animate-pulse" aria-hidden="true" />
          {dict.prices.live}
        </span>
        {items.map(({ metric, short, data }) => {
          const up = (data?.changePercent ?? 0) >= 0;
          return (
            <span key={metric} className="flex shrink-0 items-baseline gap-1.5">
              <span className="font-bold uppercase tracking-wider text-paper/55">
                {short === priceLabel(metric, data?.label ?? short, locale) ? short : short}
              </span>
              <span className="font-bold text-paper">
                {data ? formatPriceValue(data.latest.value, data.currency, locale) : ""}
              </span>
              <span className={`font-semibold ${up ? "text-[#7fd1ae]" : "text-[#f0a6a6]"}`}>
                {up ? "↑" : "↓"} {Math.abs(data?.changePercent ?? 0).toFixed(2)}%
              </span>
            </span>
          );
        })}
        <Link
          href={`/${locale}/prices`}
          className="ml-auto shrink-0 font-extrabold uppercase tracking-[0.16em] text-paper/70 transition hover:text-white"
        >
          {dict.prices.title} →
        </Link>
      </div>
    </div>
  );
}
