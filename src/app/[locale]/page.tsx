import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, locales } from "@/lib/i18n";
import { getFeaturedArticle, getLatestArticles, getTopics } from "@/lib/articles";
import ArticleCard from "@/components/ArticleCard";
import SectionHeading from "@/components/SectionHeading";
import Reveal from "@/components/Reveal";
import { absoluteUrl, formatDate } from "@/lib/format";
import { jsonLdString, websiteId } from "@/lib/seo";
import { htmlLang } from "@/lib/i18n";
import { bikramSambat, getUpcomingEvents } from "@/lib/calendar";
import { getWeather, weatherIcon, weatherKind, weatherLabel } from "@/lib/weather";
import { formatPriceValue, getLatestPrice, priceLabel } from "@/lib/prices";
import MarketTicker from "@/components/MarketTicker";

export const revalidate = 3600;

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const dict = getDictionary(raw);

  return {
    title: `${dict.brand} — ${dict.tagline}`,
    description: dict.seo.description,
    keywords: dict.seo.keywords.split(",").map((word) => word.trim()).filter(Boolean),
    alternates: {
      canonical: `/${raw}`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}`])),
    },
  };
}

export default async function HomePage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  const [featured, latest, topics, upcoming, weather, fxPrice, goldPrice] = await Promise.all([
    getFeaturedArticle(locale),
    getLatestArticles(locale, 12),
    getTopics(locale),
    getUpcomingEvents(locale, { limit: 1, days: 180 }),
    getWeather(),
    getLatestPrice("eur-npr"),
    getLatestPrice("gold-usd"),
  ]);

  const nextEvent = upcoming[0];
  const bsToday = bikramSambat(new Date(), locale);
  const daysUntilNext = nextEvent
    ? Math.max(
        0,
        Math.round(
          (new Date(`${nextEvent.dateKey}T00:00:00.000Z`).getTime() -
            Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate())) /
            86_400_000,
        ),
      )
    : null;
  const countdownLabel =
    daysUntilNext === null
      ? null
      : daysUntilNext === 0
        ? locale === "ne"
          ? "आज"
          : locale === "de"
            ? "Heute"
            : "Today"
        : daysUntilNext === 1
          ? locale === "ne"
            ? "भोलि"
            : locale === "de"
              ? "Morgen"
              : "Tomorrow"
          : locale === "ne"
            ? `${daysUntilNext} दिनमा`
            : locale === "de"
              ? `in ${daysUntilNext} Tagen`
              : `in ${daysUntilNext} days`;

  const rest = latest.filter((article) => article.id !== featured?.id);
  const aside = rest.slice(0, 4);
  const picks = rest.slice(4, 7);
  const more = rest.slice(7, 11);

  const collectionGraph = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${dict.brand} — ${dict.tagline}`,
    description: dict.seo.description,
    url: absoluteUrl(`/${locale}`),
    inLanguage: htmlLang[locale],
    isPartOf: { "@id": websiteId },
    mainEntity: {
      "@type": "ItemList",
      itemListOrder: "https://schema.org/ItemListOrderDescending",
      numberOfItems: latest.length,
      itemListElement: latest.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/${locale}/news/${article.slug}`),
        name: article.title,
      })),
    },
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "h2"],
    },
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(collectionGraph) }} />
      <MarketTicker locale={locale} />
      <section className="wrap py-8 lg:py-12">
        {featured ? (
          <div className="grid gap-10 lg:grid-cols-[1fr_20rem] lg:gap-12">
            <div>
              <ArticleCard article={featured} locale={locale} dict={dict} variant="hero" />
            </div>

            <aside className="border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <SectionHeading label={dict.ui.latest} href={`/${locale}/news`} linkLabel={dict.ui.viewAll} />
              <div>
                {aside.map((article, index) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    locale={locale}
                    dict={dict}
                    variant="compact"
                    rank={index + 1}
                  />
                ))}
              </div>
            </aside>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-line bg-surface/60 px-6 py-12 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              {dict.brand} · {dict.ui.latest}
            </p>
            <h2 className="mx-auto mt-3 max-w-xl font-serif text-3xl font-semibold leading-tight text-ink">
              {locale === "ne"
                ? "लाइभ डेस्क खुला छन् — नयाँ रिपोर्टिङ छिट्टै आउँदै छ।"
                : locale === "de"
                  ? "Die Live-Desks sind offen — neue Berichte folgen in Kürze."
                  : "The live desks are open — new reporting is on its way."}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              {locale === "ne"
                ? "पात्रो, मौसम र मूल्यहरू अहिले नै हेर्नुहोस्।"
                : locale === "de"
                  ? "Kalender, Wetter und Preise sind jetzt verfügbar."
                  : "Calendar, weather and prices are available now."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link
                href={`/${locale}/calendar`}
                className="inline-flex min-h-11 items-center rounded-full bg-ink px-5 text-[12px] font-semibold text-paper transition hover:bg-accent active:scale-[.98]"
              >
                {dict.calendar.title}
              </Link>
              <Link
                href={`/${locale}/prices`}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-5 text-[12px] font-semibold text-ink-soft transition hover:border-accent hover:text-accent active:scale-[.98]"
              >
                {dict.prices.title}
              </Link>
              <Link
                href={`/${locale}/news`}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-5 text-[12px] font-semibold text-ink-soft transition hover:border-accent hover:text-accent active:scale-[.98]"
              >
                {dict.nav.news}
              </Link>
            </div>
          </div>
        )}
      </section>

      <section className="wrap pb-10" aria-label={dict.calendar.title}>
        <SectionHeading label={dict.prices.live} href={`/${locale}/prices`} linkLabel={dict.ui.viewAll} />
        <Reveal>
          <div className="grid gap-3 md:grid-cols-3">
          <Link
            href={`/${locale}/calendar`}
            className="card-lift group rounded-xl border border-line bg-surface p-4 transition hover:border-accent/40"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {dict.calendar.title} · {dict.calendar.upcoming}
            </p>
            {nextEvent ? (
              <>
                <p className="mt-2 font-serif text-[17px] font-semibold leading-snug text-ink group-hover:text-accent">
                  {nextEvent.title}
                </p>
                <p className="mt-1 text-[11px] tabular-nums text-muted">
                  {formatDate(new Date(`${nextEvent.dateKey}T12:00:00.000Z`), locale)}
                  {countdownLabel ? ` · ${countdownLabel}` : ""}
                </p>
              </>
            ) : (
              <p className="mt-2 text-[12px] text-muted">{dict.calendar.noEvents}</p>
            )}
            <p className="mt-3 border-t border-line pt-2 text-[11px] text-muted">
              {dict.calendar.bs}: <span lang={locale === "ne" ? "ne" : undefined}>{bsToday.long}</span>
            </p>
          </Link>

          <Link
            href={`/${locale}/calendar`}
            className="card-lift group rounded-xl border border-line bg-surface p-4 transition hover:border-accent/40"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {dict.weather.title}
            </p>
            {weather ? (
              <div className="mt-2 space-y-2">
                {weather.slice(0, 2).map((city) => (
                  <p key={city.city} className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-ink-soft">{city.city}</span>
                    <span className="tabular-nums text-ink">
                      <span aria-hidden="true">{weatherIcon[weatherKind(city.code)]}</span>{" "}
                      {city.temperature}°{" "}
                      <span className="text-muted">
                        {weatherLabel(city.code, locale)} · {city.min}°–{city.max}°
                      </span>
                    </span>
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[12px] text-muted">{dict.weather.unavailable}</p>
            )}
            <p className="mt-3 border-t border-line pt-2 text-[11px] font-medium text-accent">
              {dict.weather.forecast} →
            </p>
          </Link>

          <Link
            href={`/${locale}/prices`}
            className="card-lift group rounded-xl bg-ink p-4 text-paper transition hover:bg-accent-dark"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-paper/50">
              {dict.prices.title}
            </p>
            {fxPrice ? (
              <div className="mt-2 space-y-2">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="text-[11px] text-paper/60">{dict.prices.fx}</span>
                  <span className="font-serif text-xl font-semibold tabular-nums">
                    {formatPriceValue(fxPrice.value, fxPrice.currency, locale)}
                  </span>
                </p>
                {goldPrice && (
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] text-paper/60">
                      {priceLabel("gold-usd", goldPrice.label, locale)}
                    </span>
                    <span className="font-serif text-xl font-semibold tabular-nums">
                      {formatPriceValue(goldPrice.value, goldPrice.currency, locale)}
                    </span>
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-2 text-[12px] text-paper/60">{dict.prices.empty}</p>
            )}
            <p className="mt-3 border-t border-paper/15 pt-2 text-[11px] font-medium text-paper/70">
              {dict.prices.live} →
            </p>
          </Link>
          </div>
        </Reveal>
      </section>

      <section className="relative overflow-hidden bg-night text-paper">
        <svg
          viewBox="0 0 720 120"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 top-1/2 w-[520px] -translate-y-1/2 text-paper/[0.06]"
        >
          <path d="M40 110 C 220 20, 500 20, 680 110" stroke="currentColor" strokeWidth="2" />
          <path d="M180 86 V110 M360 64 V110 M540 86 V110" stroke="currentColor" strokeWidth="2" />
          <circle cx="360" cy="38" r="7" fill="currentColor" stroke="none" />
          <path d="M0 110 H720" stroke="currentColor" strokeWidth="2" />
        </svg>
        <div className="wrap relative flex flex-col gap-8 py-12 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className="font-serif text-3xl font-extrabold leading-tight sm:text-4xl">
              {locale === "ne" ? "लाइभ डेस्क।" : locale === "de" ? "Live-Desks." : "Live desks."}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-paper/60">
              {locale === "ne"
                ? "पात्रो, मौसम र मूल्यहरू — स्वतः अद्यावधिक।"
                : locale === "de"
                  ? "Kalender, Wetter und Preise — automatisch aktualisiert."
                  : "Calendar, weather and prices — updated automatically."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href={`/${locale}/calendar`}
              className="inline-flex min-h-11 items-center rounded-full border border-paper/25 px-5 font-sans text-[12px] font-bold uppercase tracking-[0.14em] transition hover:border-paper hover:bg-paper hover:text-ink active:scale-[.98]"
            >
              {dict.calendar.title} →
            </Link>
            <Link
              href={`/${locale}/prices`}
              className="inline-flex min-h-11 items-center rounded-full border border-paper/25 px-5 font-sans text-[12px] font-bold uppercase tracking-[0.14em] transition hover:border-paper hover:bg-paper hover:text-ink active:scale-[.98]"
            >
              {dict.prices.title} →
            </Link>
            <Link
              href={`/${locale}/news`}
              className="inline-flex min-h-11 items-center rounded-full border border-paper bg-paper px-5 font-sans text-[12px] font-bold uppercase tracking-[0.14em] text-ink transition hover:bg-white active:scale-[.98]"
            >
              {dict.nav.news} →
            </Link>
          </div>
        </div>
      </section>

      {picks.length > 0 && (
        <section className="wrap py-10 lg:py-12">
          <SectionHeading
            label={dict.ui.editorsPicks}
            href={`/${locale}/news`}
            linkLabel={dict.ui.allNews}
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {picks.map((article, index) => (
              <Reveal key={article.id} delay={index * 70} className="h-full">
                <ArticleCard article={article} locale={locale} dict={dict} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section className="wrap grid gap-10 pb-4 lg:grid-cols-[1fr_19rem] lg:gap-14">
        <div>
          <SectionHeading label={dict.ui.moreStories} />
          {more.length > 0 ? (
            more.map((article, index) => (
              <Reveal key={article.id} delay={index * 60}>
                <ArticleCard article={article} locale={locale} dict={dict} variant="list" />
              </Reveal>
            ))
          ) : (
            <p className="py-6 text-sm text-muted">{dict.ui.noResults}</p>
          )}
        </div>

        <aside className="space-y-6">
          <div className="card-lift rounded-xl border border-line bg-surface p-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
              {dict.ui.browseTopics}
            </h2>
            <ul className="mt-3 divide-y divide-line/70">
              {topics.map((topic) => (
                <li key={topic.slug}>
                  <Link
                    href={`/${locale}/topics/${topic.slug}`}
                    className="flex items-center justify-between gap-3 py-2.5 text-[13px] text-ink-soft transition hover:text-accent"
                  >
                    <span>{topic.name}</span>
                    <span className="text-[11px] text-muted">{topic.articleCount}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={`/${locale}/topics`}
              className="mt-3 inline-block text-[11.5px] font-medium text-accent hover:text-accent-dark"
            >
              {dict.ui.viewAll} →
            </Link>
          </div>

          <div className="rounded-xl bg-ink p-5 text-paper">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-paper/40">
              {dict.about.standardsTitle}
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-paper/75">{dict.about.standards}</p>
          </div>
        </aside>
      </section>

    </div>
  );
}
