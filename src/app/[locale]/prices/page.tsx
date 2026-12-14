import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, locales, htmlLang } from "@/lib/i18n";
import {
  PRICE_GROUPS,
  formatPriceValue,
  getLatestPrice,
  getPriceSeries,
  priceGroupOf,
  priceLabel,
  type PriceSeries,
} from "@/lib/prices";
import { formatDate } from "@/lib/format";
import { absoluteUrl } from "@/lib/format";
import { breadcrumbGraph, jsonLdString } from "@/lib/seo";
import { ensureLivePrices } from "@/lib/pricefeed";
import type { PriceView } from "@/lib/price-view";
import PriceLiveBoard from "@/components/PriceLiveBoard";
import Reveal from "@/components/Reveal";

type PageProps = { params: Promise<{ locale: string }> };

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const dict = getDictionary(raw);
  return {
    title: `${dict.prices.title} — ${dict.brand}`,
    description: dict.prices.subtitle,
    keywords: [
      ...dict.seo.keywords.split(",").map((word) => word.trim()).filter(Boolean),
      "gold price today",
      "oil price",
      "exchange rates",
      "Bitcoin price",
      "सुनको मूल्य",
    ],
    alternates: {
      canonical: `/${raw}/prices`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}/prices`])),
    },
  };
}

function trend(change: number) {
  if (Math.abs(change) < 0.0001) return { symbol: "→", tone: "text-muted", stroke: "#6d625a" };
  return change > 0
    ? { symbol: "↑", tone: "text-jade", stroke: "#0f6b52" }
    : { symbol: "↓", tone: "text-accent", stroke: "#b3202a" };
}

function Sparkline({ item }: { item: PriceSeries }) {
  const values = item.history.map((point) => point.value);
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const coords = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 26 - ((value - min) / span) * 22;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-9 w-full" aria-hidden="true">
      <polyline
        points={coords}
        fill="none"
        stroke={trend(item.change).stroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const BENCHMARKS = ["gold-usd", "brent-usd", "btc-usd", "sp500"];

export default async function PricesPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  await ensureLivePrices();
  const [series, fx] = await Promise.all([getPriceSeries(30), getLatestPrice("eur-npr")]);

  const liveSeries: PriceView[] = series.map((item) => ({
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
  }));

  const grouped = new Map<string, PriceSeries[]>();
  for (const item of series) {
    const group = priceGroupOf(item.metric, item.region);
    const list = grouped.get(group) ?? [];
    list.push(item);
    grouped.set(group, list);
  }
  const visibleGroups = PRICE_GROUPS.filter((group) => (grouped.get(group.id) ?? []).length > 0);
  const benchmarks = BENCHMARKS.map((metric) => series.find((item) => item.metric === metric)).filter(
    (item): item is PriceSeries => Boolean(item),
  );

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
    variableMeasured: series.map((item) => priceLabel(item.metric, item.label, locale)),
  };

  const fxChange = fx ? (series.find((item) => item.metric === "eur-npr")?.changePercent ?? 0) : 0;
  const fxTrend = trend(fxChange);

  return (
    <div className="wrap max-w-6xl py-10 lg:py-12">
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

      {visibleGroups.length > 1 && (
        <nav aria-label={dict.prices.title} className="mt-6 flex flex-wrap gap-2">
          {visibleGroups.map((group) => (
            <a
              key={group.id}
              href={`#prices-${group.id}`}
              className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12px] font-medium text-ink-soft transition hover:border-accent hover:text-accent"
            >
              {dict.prices.groups[group.id]}
            </a>
          ))}
        </nav>
      )}

      <PriceLiveBoard
        initial={{ updatedAt: new Date().toISOString(), series: liveSeries }}
        locale={locale}
        labels={{
          live: dict.prices.live,
          trend: dict.prices.trend,
          autoUpdate: dict.prices.autoUpdate,
          converter: dict.prices.converter,
          amount: dict.prices.amount,
          swap: dict.prices.swap,
          conversionNote: dict.prices.conversionNote,
          fx: dict.prices.fx,
        }}
        benchmarks={BENCHMARKS}
      />

      {fx && (
        <section className="mt-6 overflow-hidden rounded-2xl bg-ink p-6 text-paper sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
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
            <p className={`text-[13px] font-semibold ${fxChange >= 0 ? "text-[#9adbcf]" : "text-[#f0a6a6]"}`}>
              {fxTrend.symbol} {Math.abs(fxChange).toFixed(2)}% {dict.prices.change}
            </p>
          </div>

          {benchmarks.length > 0 && (
            <div className="mt-6 border-t border-paper/15 pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-paper/50">
                {dict.prices.benchmarks}
              </p>
              <dl className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {benchmarks.map((item) => {
                  const itemTrend = trend(item.change);
                  return (
                    <div key={item.metric}>
                      <dt className="text-[11px] text-paper/60">
                        {priceLabel(item.metric, item.label, locale)}
                      </dt>
                      <dd className="mt-0.5 font-serif text-lg font-semibold tabular-nums">
                        {formatPriceValue(item.latest.value, item.currency, locale)}
                        <span
                          className={`ml-2 align-middle text-[11px] font-semibold ${
                            item.change >= 0 ? "text-[#9adbcf]" : "text-[#f0a6a6]"
                          }`}
                        >
                          {itemTrend.symbol} {Math.abs(item.changePercent).toFixed(2)}%
                        </span>
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          )}
        </section>
      )}

      <p className="mt-4 rounded-lg border border-line bg-paper-deep/50 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
        {dict.prices.sample}
      </p>

      <div className="mt-9 space-y-12">
        {visibleGroups.map((group) => {
          const items = grouped.get(group.id) ?? [];
          return (
            <section key={group.id} id={`prices-${group.id}`} className="scroll-mt-24">
              <h2 className="flex flex-wrap items-baseline gap-x-3 border-b border-ink/15 pb-2">
                <span className="font-serif text-xl font-semibold text-ink">
                  {dict.prices.groups[group.id]}
                </span>
                <span className="text-[11px] uppercase tracking-[0.16em] text-muted">
                  {items.length} · {dict.prices.live}
                </span>
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item, index) => {
                  const itemTrend = trend(item.change);
                  const values = item.history.map((point) => point.value);
                  const low = values.length ? Math.min(...values) : item.latest.value;
                  const high = values.length ? Math.max(...values) : item.latest.value;
                  const recent = [...item.history].slice(-5).reverse();
                  return (
                    <Reveal key={item.metric} delay={(index % 3) * 70} className="h-full">
                    <article className="card-lift flex h-full flex-col rounded-xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(23,18,14,0.05)]">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-[13px] font-semibold text-ink">
                            {priceLabel(item.metric, item.label, locale)}
                          </h3>
                          <p className="mt-0.5 text-[10.5px] text-muted">
                            {dict.prices.per} {item.unit}
                          </p>
                        </div>
                        <span className={`text-lg font-semibold ${itemTrend.tone}`} aria-hidden="true">
                          {itemTrend.symbol}
                        </span>
                      </div>

                      <p className="mt-3 font-serif text-2xl font-semibold tabular-nums text-ink">
                        {formatPriceValue(item.latest.value, item.currency, locale)}
                      </p>
                      <p className={`mt-0.5 text-[11.5px] font-medium ${itemTrend.tone}`}>
                        {item.change > 0 ? "+" : ""}
                        {formatPriceValue(Math.abs(item.change), item.currency, locale).replace(
                          ` ${item.currency}`,
                          "",
                        )}{" "}
                        ({item.changePercent >= 0 ? "+" : ""}
                        {item.changePercent.toFixed(2)}%) {dict.prices.change}
                      </p>

                      <div className="mt-3">
                        <Sparkline item={item} />
                        <p className="mt-1 flex items-center justify-between text-[10px] tabular-nums text-muted">
                          <span>
                            {dict.prices.range}: {formatPriceValue(low, item.currency, locale)}
                          </span>
                          <span>{formatPriceValue(high, item.currency, locale)}</span>
                        </p>
                      </div>

                      <div className="mt-3 border-t border-line pt-2.5">
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                          {dict.prices.history}
                        </p>
                        <ul className="mt-1.5 space-y-1">
                          {recent.map((point) => (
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
                    </Reveal>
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
