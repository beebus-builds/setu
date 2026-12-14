import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, locales, htmlLang } from "@/lib/i18n";
import { formatPriceValue, getPriceSeries, priceFontClass } from "@/lib/prices";
import { regionLabel, type Region } from "@/lib/holidays";
import { formatDate } from "@/lib/format";
import { getLatestPrice } from "@/lib/prices";
import { absoluteUrl } from "@/lib/format";
import { breadcrumbGraph, jsonLdString } from "@/lib/seo";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const dict = getDictionary(raw);
  return {
    title: `${dict.prices.title} — ${dict.brand}`,
    description: dict.prices.subtitle,
    alternates: {
      canonical: `/${raw}/prices`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}/prices`])),
    },
  };
}

function trend(change: number) {
  if (Math.abs(change) < 0.0001) return { symbol: "→", tone: "text-muted" };
  return change > 0
    ? { symbol: "↑", tone: "text-accent" }
    : { symbol: "↓", tone: "text-jade" };
}

export default async function PricesPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  const [series, fx] = await Promise.all([
    getPriceSeries(8),
    getLatestPrice("eur-npr"),
  ]);

  const grouped = new Map<string, typeof series>();
  for (const item of series) {
    const list = grouped.get(item.region) ?? [];
    list.push(item);
    grouped.set(item.region, list);
  }

  const regions: Region[] = ["NP", "DE", "INTL"];
  const breadcrumbs = breadcrumbGraph([
    { name: dict.brand, path: `/${locale}` },
    { name: dict.prices.title, path: `/${locale}/prices` },
  ]);

  const graph = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: dict.prices.title,
    description: dict.prices.subtitle,
    url: absoluteUrl(`/${locale}/prices`),
    inLanguage: htmlLang[locale],
    creator: { "@type": "Organization", name: dict.brand },
    variableMeasured: series.map((item) => item.label),
  };

  const fxChange = fx
    ? series.find((item) => item.metric === "eur-npr")?.changePercent ?? 0
    : 0;
  const fxTrend = trend(fxChange);

  return (
    <div className="wrap max-w-5xl py-10 lg:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(graph) }}
      />

      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          {dict.brand} · {dict.prices.title}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-ink sm:text-5xl">
          {dict.prices.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{dict.prices.subtitle}</p>
      </header>

      {fx && (
        <section className="mt-7 overflow-hidden rounded-2xl bg-ink p-6 text-paper sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-paper/50">
                {dict.prices.fx}
              </p>
              <p className="mt-2 font-serif text-4xl font-semibold tabular-nums sm:text-5xl">
                {formatPriceValue(fx.value, fx.currency, locale)}
              </p>
              <p className="mt-1 text-[11.5px] text-paper/60">
                {dict.prices.updated} {formatDate(fx.recordedAt, locale)}
              </p>
            </div>
            <p className={`text-[13px] font-semibold ${fxTrend.tone === "text-accent" ? "text-[#f0a6a6]" : "text-[#9adbcf]"}`}>
              {fxTrend.symbol} {Math.abs(fxChange).toFixed(2)}% {dict.prices.change}
            </p>
          </div>
        </section>
      )}

      <p className="mt-4 rounded-lg border border-line bg-paper-deep/50 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
        {dict.prices.sample}
      </p>

      <div className="mt-9 space-y-10">
        {regions.map((region) => {
          const items = grouped.get(region) ?? [];
          if (items.length === 0) return null;
          return (
            <section key={region}>
              <h2 className="border-b border-ink/15 pb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink">
                {regionLabel[locale][region]}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {items.map((item) => {
                  const itemTrend = trend(item.change);
                  return (
                    <article
                      key={item.metric}
                      className="rounded-xl border border-line bg-surface p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-[13px] font-semibold text-ink">{item.label}</h3>
                          <p className="mt-0.5 text-[10.5px] text-muted">
                            {dict.prices.per} · {item.unit}
                          </p>
                        </div>
                        <span className={`text-lg font-semibold ${priceFontClass(item.region)}`}>
                          {itemTrend.symbol}
                        </span>
                      </div>

                      <p className="mt-3 font-serif text-2xl font-semibold tabular-nums text-ink">
                        {formatPriceValue(item.latest.value, item.currency, locale)}
                      </p>
                      <p className={`mt-0.5 text-[11.5px] font-medium ${itemTrend.tone}`}>
                        {item.change > 0 ? "+" : ""}
                        {item.change.toFixed(item.currency === "NPR" ? 2 : 4)} ({item.changePercent >= 0 ? "+" : ""}
                        {item.changePercent.toFixed(2)}%) {dict.prices.change}
                      </p>

                      <div className="mt-3 border-t border-line pt-2.5">
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                          {dict.prices.history}
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {item.history.map((point) => (
                            <li
                              key={`${item.metric}-${point.recordedAt.toISOString()}`}
                              className="flex items-center justify-between text-[10.5px] tabular-nums"
                            >
                              <span className="text-muted">
                                {new Intl.DateTimeFormat(htmlLang[locale], {
                                  day: "2-digit",
                                  month: "short",
                                  timeZone: "UTC",
                                }).format(point.recordedAt)}
                              </span>
                              <span className="text-ink-soft">
                                {formatPriceValue(point.value, item.currency, locale)}
                              </span>
                            </li>
                          ))}
                        </ul>
                        {item.latest.source && (
                          <p className="mt-2 text-[9.5px] text-muted">
                            {dict.prices.source}: {item.latest.source}
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}

        {series.length === 0 && (
          <p className="rounded-xl border border-dashed border-line px-4 py-12 text-center text-sm text-muted">
            {dict.prices.empty}
          </p>
        )}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <p className="text-[11px] text-muted">{dict.prices.disclaimer}</p>
        <Link
          href={`/${locale}/calendar`}
          className="text-[11.5px] font-medium text-accent transition hover:text-accent-dark"
        >
          {dict.calendar.title} →
        </Link>
      </div>
    </div>
  );
}
