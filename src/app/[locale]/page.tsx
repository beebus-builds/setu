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
import { sections, sectionPath, cultureThemes } from "@/lib/sections";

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

/** Copy that belongs to the front page itself, kept out of the shared dictionary. */
function frontPageCopy(locale: string) {
  if (locale === "ne") {
    return {
      desks: "विभागहरू",
      desksNote: "पत्रिकाका दस डेस्क — संसारदेखि नेपालसम्म।",
      culture: "संस्कृति र सम्पदा",
      cultureNote:
        "चाडपर्व, सम्पदा, भाषा, शिल्प, खानपान र कला — नेपाली जीवनका दीर्घकालीन कथा।",
      cultureCta: "संस्कृति डेस्क खोल्नुहोस्",
      almanac: "पात्रो",
      openDesk: "डेस्क खुला छ",
      frontPage: "आजको मुखपृष्ठ",
      latestLabel: "ताजा",
      noStories: "यो डेस्कमा पहिलो रिपोर्ट तयार हुँदैछ।",
      standards: "सम्पादकीय मानक",
      readDesk: "डेस्क हेर्नुहोस्",
      stories: "रिपोर्ट",
    };
  }
  if (locale === "de") {
    return {
      desks: "Ressorts",
      desksNote: "Zehn Ressorts — von der Welt bis Nepal.",
      culture: "Kultur & Erbe",
      cultureNote:
        "Feste, Erbe, Sprachen, Handwerk, Essen und Künste — die langen Geschichten des nepalesischen Lebens.",
      cultureCta: "Zum Kultur-Ressort",
      almanac: "Almanach",
      openDesk: "Ressort geöffnet",
      frontPage: "Die Titelseite",
      latestLabel: "Aktuell",
      noStories: "Der erste Bericht aus diesem Ressort ist in Arbeit.",
      standards: "Redaktionelle Standards",
      readDesk: "Ressort öffnen",
      stories: "Beiträge",
    };
  }
  return {
    desks: "The desks",
    desksNote: "Ten desks, from the world to Nepal.",
    culture: "Culture & Heritage",
    cultureNote:
      "Festivals, heritage, language, craft, food and the arts — the long stories of Nepali life.",
    cultureCta: "Open the Culture desk",
    almanac: "Almanac",
    openDesk: "Desk open",
    frontPage: "The front page",
    latestLabel: "Latest",
    noStories: "The first report from this desk is being prepared.",
    standards: "Editorial standards",
    readDesk: "Open desk",
    stories: "stories",
  };
}

export default async function HomePage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);
  const copy = frontPageCopy(locale);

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
  const supporting = rest.slice(0, 4);
  const more = rest.slice(4, 10);

  // A live strip, only when there is genuinely a story filed in the last
  // eight hours. No filler, no invented "breaking" labels.
  const freshest = latest[0];
  const isFresh =
    freshest !== undefined &&
    Date.now() - new Date(freshest.publishedAt).getTime() < 8 * 60 * 60 * 1000;

  const counts = new Map(topics.map((topic) => [topic.slug, topic.articleCount]));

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

      {/* Latest strip — real stories only, and only when one is actually new. */}
      {isFresh && freshest && (
        <div className="border-b border-line bg-paper-deep/60">
          <div className="rise wrap flex items-baseline gap-3 overflow-hidden py-2">
            <span className="shrink-0 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {copy.latestLabel}
            </span>
            <Link
              href={`/${locale}/news/${freshest.slug}`}
              className="truncate font-serif text-[15px] text-ink transition hover:text-accent"
            >
              {freshest.title}
            </Link>
            <span className="ml-auto shrink-0 font-sans text-[10.5px] tabular-nums text-muted">
              {formatDate(freshest.publishedAt, locale, "short")}
            </span>
          </div>
        </div>
      )}

      {/* Front page lead */}
      <section className="wrap pt-7 pb-10 lg:pt-10" aria-label={copy.frontPage}>
        {featured ? (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20.5rem] lg:gap-0">
            <div className="lg:pr-8">
              <ArticleCard
                article={featured}
                locale={locale}
                dict={dict}
                variant="hero"
                headingLevel="h1"
              />
            </div>
            <aside className="border-t border-ink pt-3 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
              <SectionHeading
                label={dict.ui.latest}
                href={`/${locale}/news`}
                linkLabel={dict.ui.viewAll}
              />
              {supporting.length > 0 ? (
                supporting.map((article, index) => (
                  <ArticleCard
                    key={article.id}
                    article={article}
                    locale={locale}
                    dict={dict}
                    variant="compact"
                    rank={index + 1}
                  />
                ))
              ) : (
                <p className="py-4 text-[13px] leading-relaxed text-muted">{copy.noStories}</p>
              )}
            </aside>
          </div>
        ) : (
          <div className="grid gap-8 border-b border-line pb-10 lg:grid-cols-[minmax(0,1fr)_20.5rem] lg:gap-0">
            <div className="lg:pr-8">
              <p className="kicker">{copy.frontPage}</p>
              <h1 className="mt-3 max-w-[18ch] font-serif text-[2.6rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink sm:text-[3.4rem]">
                {locale === "ne"
                  ? "समाचार कक्ष खुला छ।"
                  : locale === "de"
                    ? "Die Redaktion ist offen."
                    : "The desks are open."}
              </h1>
              <p className="mt-4 max-w-[54ch] font-serif text-[1.18rem] leading-[1.5] text-ink-soft">
                {locale === "ne"
                  ? "पहिलो रिपोर्ट सम्पादनमा छ। त्यतिन्जेल पात्रो, मौसम र बजार हेर्नुहोस् — वा कुनै पनि डेस्क खोलेर हेर्नुहोस्।"
                  : locale === "de"
                    ? "Der erste Bericht ist in der Redaktion. Bis dahin: Kalender, Wetter und Märkte — oder ein Blick in eines der Ressorts."
                    : "The first report is in editing. Until then: the calendar, the weather and the markets — or open any desk below."}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-3 font-sans text-[11.5px] uppercase tracking-[0.1em]">
                <Link href={`/${locale}/news`} className="text-accent transition hover:text-accent-dark">
                  {dict.ui.allNews} →
                </Link>
                <Link href={`/${locale}/calendar`} className="text-ink-soft transition hover:text-accent">
                  {dict.calendar.title}
                </Link>
                <Link href={`/${locale}/prices`} className="text-ink-soft transition hover:text-accent">
                  {dict.prices.title}
                </Link>
              </div>
            </div>
            <aside className="border-t border-ink pt-3 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
              <SectionHeading label={copy.desks} />
              <ul>
                {sections.slice(0, 6).map((section) => (
                  <li key={section.slug} className="border-b border-line py-2.5 last:border-b-0">
                    <Link
                      href={sectionPath(locale, section.slug)}
                      className="flex items-baseline justify-between gap-3 font-serif text-[1.05rem] text-ink transition hover:text-accent"
                    >
                      <span>{section.name[locale]}</span>
                      <span className="font-sans text-[10.5px] tabular-nums text-muted">
                        {counts.get(section.topic) ?? 0}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        )}
      </section>

      {/* The desks — a typographic index of the paper. */}
      <section className="wrap pb-12" aria-label={copy.desks}>
        <SectionHeading
          label={copy.desks}
          href={`/${locale}/news`}
          linkLabel={dict.ui.allNews}
        />
        <p className="-mt-2 mb-6 max-w-[60ch] text-[13.5px] leading-relaxed text-muted">{copy.desksNote}</p>
        <div className="grid gap-x-10 gap-y-0 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section, index) => (
            <Reveal key={section.slug} delay={Math.min(index, 5) * 45} className="h-full">
              <Link
                href={sectionPath(locale, section.slug)}
                className="group flex h-full items-baseline justify-between gap-4 border-b border-line py-3 transition-colors hover:border-ink"
              >
                <span className="min-w-0">
                  <span className="font-serif text-[1.2rem] text-ink transition-colors group-hover:text-accent">
                    {section.name[locale]}
                  </span>
                  <span className="mt-0.5 block truncate text-[12px] text-muted">{section.blurb[locale]}</span>
                </span>
                <span className="shrink-0 font-sans text-[10.5px] uppercase tracking-[0.1em] text-muted">
                  {counts.get(section.topic) ?? 0}
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Culture & Heritage — the paper's own room, in heritage colours. */}
      <section className="border-y border-line bg-paper-deep/50" aria-label={copy.culture}>
        <div className="wrap grid gap-8 py-10 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-12">
          <div>
            <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-heritage-madder">
              {copy.culture}
            </p>
            <h2 className="mt-2 font-serif text-[2rem] font-medium leading-[1.08] text-ink sm:text-[2.4rem]">
              <Link href={`/${locale}/culture`} className="transition-colors hover:text-heritage-madder">
                {locale === "ne"
                  ? "जीवित सम्पदाका कथा"
                  : locale === "de"
                    ? "Geschichten eines lebendigen Erbes"
                    : "Stories of a living heritage"}
              </Link>
            </h2>
            <p className="mt-3 max-w-[42ch] text-[13.5px] leading-relaxed text-ink-soft">{copy.cultureNote}</p>
            <Link
              href={`/${locale}/culture`}
              className="mt-4 inline-block border-b border-heritage-madder pb-0.5 font-sans text-[11.5px] uppercase tracking-[0.1em] text-heritage-madder transition hover:text-accent"
            >
              {copy.cultureCta} →
            </Link>
          </div>
          <ul className="grid gap-x-8 gap-y-0 sm:grid-cols-2">
            {cultureThemes.map((theme) => (
              <li key={theme.slug} className="border-b border-line py-2.5">
                <Link
                  href={`/${locale}/culture#${theme.slug}`}
                  className="group flex items-baseline justify-between gap-3"
                >
                  <span className="font-serif text-[1.02rem] text-ink transition-colors group-hover:text-heritage-madder">
                    {theme.name[locale]}
                  </span>
                  <span
                    className="h-1.5 w-1.5 shrink-0 bg-heritage-turmeric/70"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* More stories, as a two-column reading list. */}
      {more.length > 0 && (
        <section className="wrap py-10" aria-label={dict.ui.moreStories}>
          <SectionHeading label={dict.ui.moreStories} href={`/${locale}/news`} linkLabel={dict.ui.allNews} />
          <div className="grid gap-x-10 sm:grid-cols-2">
            {more.map((article, index) => (
              <Reveal key={article.id} delay={(index % 2) * 90 + Math.floor(index / 2) * 40}>
                <ArticleCard article={article} locale={locale} dict={dict} variant="list" />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Almanac — calendar, weather and markets, set as a newspaper column. */}
      <section className="wrap pb-12" aria-label={copy.almanac}>
        <SectionHeading label={copy.almanac} href={`/${locale}/calendar`} linkLabel={dict.ui.viewAll} />
        <div className="grid gap-8 sm:grid-cols-3 sm:gap-0">
          <Reveal className="sm:pr-6">
          <Link
            href={`/${locale}/calendar`}
            className="group block"
          >
            <p className="kicker text-muted">
              {dict.calendar.title} · {dict.calendar.upcoming}
            </p>
            {nextEvent ? (
              <>
                <p className="mt-1.5 font-serif text-[1.15rem] leading-snug text-ink transition-colors group-hover:text-accent">
                  {nextEvent.title}
                </p>
                <p className="mt-1 font-sans text-[11px] tabular-nums text-muted">
                  {formatDate(new Date(`${nextEvent.dateKey}T12:00:00.000Z`), locale)}
                  {countdownLabel ? ` · ${countdownLabel}` : ""}
                </p>
              </>
            ) : (
              <p className="mt-1.5 text-[12px] text-muted">{dict.calendar.noEvents}</p>
            )}
            <p className="mt-2 border-t border-line pt-1.5 font-sans text-[11px] text-muted">
              {dict.calendar.bs}:{" "}
              <span lang={locale === "ne" ? "ne" : undefined}>{bsToday.long}</span>
            </p>
          </Link>
          </Reveal>

          <Reveal delay={90} className="sm:col-rule sm:px-6">
          <Link href={`/${locale}/calendar`} className="group block">
            <p className="kicker text-muted">{dict.weather.title}</p>
            {weather ? (
              <div className="mt-1.5 space-y-1">
                {weather.slice(0, 3).map((city) => (
                  <p key={city.city} className="flex items-baseline justify-between gap-2 text-[12px]">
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
              <p className="mt-1.5 text-[12px] text-muted">{dict.weather.unavailable}</p>
            )}
            <p className="mt-2 border-t border-line pt-1.5 font-sans text-[11px] uppercase tracking-[0.1em] text-accent">
              {dict.weather.forecast} →
            </p>
          </Link>
          </Reveal>

          <Reveal delay={180} className="sm:col-rule sm:pl-6">
          <Link href={`/${locale}/prices`} className="group block">
            <p className="kicker text-muted">{dict.prices.title}</p>
            {fxPrice ? (
              <div className="mt-1.5 space-y-1">
                <p className="flex items-baseline justify-between gap-2">
                  <span className="text-[11.5px] text-muted">{dict.prices.fx}</span>
                  <span className="font-serif text-[1.15rem] tabular-nums text-ink">
                    {formatPriceValue(fxPrice.value, fxPrice.currency, locale)}
                  </span>
                </p>
                {goldPrice && (
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="text-[11.5px] text-muted">
                      {priceLabel("gold-usd", goldPrice.label, locale)}
                    </span>
                    <span className="font-serif text-[1.15rem] tabular-nums text-ink">
                      {formatPriceValue(goldPrice.value, goldPrice.currency, locale)}
                    </span>
                  </p>
                )}
              </div>
            ) : (
              <p className="mt-1.5 text-[12px] text-muted">{dict.prices.empty}</p>
            )}
            <p className="mt-2 border-t border-line pt-1.5 font-sans text-[11px] uppercase tracking-[0.1em] text-accent">
              {dict.prices.live} →
            </p>
          </Link>
          </Reveal>
        </div>
      </section>

      {/* Standards note — the paper's own statement, not a card. */}
      <section className="wrap pb-14">
        <div className="border-t border-ink pt-4 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
          <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
            {copy.standards}
          </h2>
          <div>
            <p className="mt-2 max-w-[70ch] text-[13.5px] leading-relaxed text-ink-soft lg:mt-0">
              {dict.about.standards}
            </p>
            <p className="mt-3 font-sans text-[11.5px] uppercase tracking-[0.1em] text-muted">
              <Link href={`/${locale}/about`} className="text-accent hover:text-accent-dark">
                {dict.nav.about} →
              </Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
