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
 * a decorative empty band. The readings drift past as a slow marquee (paused
 * by hover or keyboard focus, stopped entirely under reduced motion, where the
 * strip scrolls by hand instead).
 */
export default async function MarketTicker({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const series = await getPriceSeries(2).catch(() => []);
  const items = TICKER_METRICS.map((entry) => ({
    ...entry,
    data: series.find((item) => item.metric === entry.metric),
  })).filter((entry) => entry.data);

  if (items.length === 0) return null;

  const group = (duplicate: boolean) => (
    <div
      className="flex shrink-0 items-center gap-6 whitespace-nowrap pr-6"
      aria-hidden={duplicate || undefined}
    >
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
    </div>
  );

  return (
    <div className="ticker border-b border-line bg-paper-deep/50">
      <div className="wrap flex items-center gap-4 py-1.5 font-sans text-[11px] tabular-nums">
        <span className="flex shrink-0 items-center gap-1.5 font-semibold uppercase tracking-[0.16em] text-muted">
          <span
            className="h-1.5 w-1.5 rounded-full bg-accent motion-safe:animate-pulse"
            aria-hidden="true"
          />
          {dict.prices.live}
        </span>
        <div className="no-scrollbar relative min-w-0 flex-1 overflow-hidden motion-reduce:overflow-x-auto">
          <div className="ticker-track flex w-max">
            {group(false)}
            {group(true)}
          </div>
        </div>
        <Link
          href={`/${locale}/prices`}
          className="shrink-0 uppercase tracking-[0.12em] text-accent transition hover:text-accent-dark"
        >
          {dict.prices.title} →
        </Link>
      </div>
    </div>
  );
}