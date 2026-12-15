import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { htmlLang, isLocale, locales } from "@/lib/i18n";
import {
  bikramSambat,
  dateKey,
  getCalendarEvents,
  getUpcomingEvents,
  groupByDay,
  isValidMonthKey,
  monthGrid,
  monthKey,
  monthLabel,
  shiftMonth,
} from "@/lib/calendar";
import { isRegion, kindLabel, regionLabel, type Region } from "@/lib/holidays";
import { getWeather } from "@/lib/weather";
import { formatDate } from "@/lib/format";
import { getCurrentUser } from "@/lib/auth";
import { breadcrumbGraph, jsonLdString } from "@/lib/seo";
import { absoluteUrl } from "@/lib/format";
import SectionHeading from "@/components/SectionHeading";
import TimeBridge from "@/components/TimeBridge";
import CommunityEventForm from "@/components/CommunityEventForm";
import WeatherPanel from "@/components/WeatherPanel";
import YearGlance from "@/components/YearGlance";
import BsDateConverter from "@/components/BsDateConverter";
import WorldClocks from "@/components/WorldClocks";
import Reveal from "@/components/Reveal";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ month?: string; region?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const dict = getDictionary(raw);
  return {
    title: `${dict.calendar.title} — ${dict.brand}`,
    description: dict.calendar.subtitle,
    alternates: {
      canonical: `/${raw}/calendar`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}/calendar`])),
    },
  };
}

const regionOrder: Region[] = ["NP", "DE", "INTL"];

const kindMark: Record<string, string> = {
  HOLIDAY: "bg-accent",
  FESTIVAL: "bg-jade",
  OBSERVANCE: "bg-ink-soft",
  COMMUNITY: "bg-muted",
};

function weekdayNames(locale: Parameters<typeof monthLabel>[1], weekStartsOn: 0 | 1) {
  const formatter = new Intl.DateTimeFormat(htmlLang[locale], {
    weekday: "short",
    timeZone: "UTC",
  });
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(new Date(Date.UTC(2024, 0, 7 + ((index + weekStartsOn) % 7)))),
  );
}

export default async function CalendarPage({ params, searchParams }: PageProps) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  const region = isRegion(query.region) ? query.region : undefined;
  const month = isValidMonthKey(query.month) ? query.month : monthKey(new Date());
  const weekStartsOn: 0 | 1 = locale === "ne" ? 0 : 1;
  const grid = monthGrid(month, weekStartsOn);

  const firstDay = grid.days[0].date;
  const lastDay = grid.days[grid.days.length - 1].date;

  const [events, upcoming, weather, user, yearEvents] = await Promise.all([
    getCalendarEvents(firstDay, lastDay, locale, { region }),
    getUpcomingEvents(locale, { region, limit: 8, days: 150 }),
    getWeather(),
    getCurrentUser(),
    getCalendarEvents(
      new Date(Date.UTC(grid.year, 0, 1)),
      new Date(Date.UTC(grid.year, 11, 31)),
      locale,
      { region },
    ),
  ]);

  const byDay = groupByDay(events);
  const yearByDay = groupByDay(yearEvents);
  const today = dateKey(new Date());
  const bs = bikramSambat(new Date(), locale);
  const weekdays = weekdayNames(locale, weekStartsOn);
  const countdownLabel = (key: string) => {
    const days = Math.max(
      0,
      Math.round((new Date(`${key}T00:00:00.000Z`).getTime() - new Date(`${today}T00:00:00.000Z`).getTime()) / 86_400_000),
    );
    if (days === 0) return locale === "ne" ? "आज" : locale === "de" ? "Heute" : "Today";
    if (days === 1) return locale === "ne" ? "भोलि" : locale === "de" ? "Morgen" : "Tomorrow";
    return locale === "ne" ? `${days} दिनमा` : locale === "de" ? `in ${days} Tagen` : `in ${days} days`;
  };

  const monthHref = (value: string) =>
    `/${locale}/calendar?month=${value}${region ? `&region=${region}` : ""}`;
  const regionHref = (value?: Region) =>
    `/${locale}/calendar?month=${month}${value ? `&region=${value}` : ""}`;

  const filterClass = (active: boolean) =>
    `shrink-0 whitespace-nowrap border-b-2 pb-1 font-sans text-[11px] uppercase tracking-[0.1em] transition ${
      active
        ? "border-accent font-semibold text-accent"
        : "border-transparent text-muted hover:border-line-strong hover:text-ink"
    }`;

  const breadcrumbs = breadcrumbGraph([
    { name: dict.brand, path: `/${locale}` },
    { name: dict.calendar.title, path: `/${locale}/calendar` },
  ]);

  const eventGraph = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: dict.calendar.title,
    numberOfItems: upcoming.length,
    itemListElement: upcoming.map((event, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Event",
        name: event.title,
        startDate: event.dateKey,
        endDate: event.endDateKey ?? event.dateKey,
        eventStatus: "https://schema.org/EventScheduled",
        location: {
          "@type": "Place",
          name: regionLabel.en[event.region],
        },
        url: absoluteUrl(monthHref(month)),
      },
    })),
  };

  return (
    <div className="wrap max-w-6xl py-8 lg:py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(eventGraph) }}
      />

      <header className="border-b border-ink pb-4">
        <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent">
          {dict.brand} · {dict.calendar.title}
        </p>
        <h1 className="mt-2 font-serif text-[2.5rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink sm:text-[3rem]">
          {dict.calendar.title}
        </h1>
        <p className="mt-2 max-w-[62ch] font-serif text-[1.05rem] leading-[1.5] text-ink-soft">
          {dict.calendar.subtitle}
        </p>
      </header>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line pb-2">
        <Link href={regionHref()} aria-current={!region ? "true" : undefined} className={filterClass(!region)}>
          {dict.calendar.all}
        </Link>
        {regionOrder.map((option) => (
          <Link
            key={option}
            href={regionHref(option)}
            aria-current={region === option ? "true" : undefined}
            className={filterClass(region === option)}
          >
            {regionLabel[locale][option]}
          </Link>
        ))}
        <a
          href={`/api/calendar${region ? `?region=${region}` : ""}`}
          className="ml-auto font-sans text-[11px] uppercase tracking-[0.1em] text-ink-soft underline decoration-line-strong underline-offset-2 transition hover:text-accent hover:decoration-accent"
        >
          {dict.calendar.download} ↓
        </a>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_19rem]">
        <section aria-label={dict.calendar.monthView}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif text-[1.7rem] font-medium leading-none text-ink">
                {monthLabel(month, locale)}
              </h2>
              <span className="flex items-baseline gap-2 font-sans text-[13px] text-muted">
                <Link
                  href={monthHref(shiftMonth(month, -1))}
                  aria-label="Previous month"
                  className="transition hover:text-accent"
                >
                  ‹
                </Link>
                <Link
                  href={monthHref(shiftMonth(month, 1))}
                  aria-label="Next month"
                  className="transition hover:text-accent"
                >
                  ›
                </Link>
              </span>
              <Link
                href={monthHref(monthKey(new Date()))}
                className="font-sans text-[10.5px] uppercase tracking-[0.1em] text-accent underline decoration-accent/40 underline-offset-2 transition hover:decoration-accent"
              >
                {dict.calendar.today}
              </Link>
            </div>
            {region && (
              <span className="font-sans text-[10.5px] uppercase tracking-[0.12em] text-muted">
                {regionLabel[locale][region]}
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-7 border-l border-t border-line text-center">
            {weekdays.map((day) => (
              <div
                key={day}
                className="border-b border-r border-line bg-paper-deep/50 px-1 py-1.5 font-sans text-[10px] font-semibold uppercase tracking-[0.1em] text-muted"
              >
                {day}
              </div>
            ))}

            {grid.days.map((day) => {
              const dayEvents = byDay.get(day.key) ?? [];
              const isToday = day.key === today;
              return (
                <div
                  key={day.key}
                  className={`min-h-[4.6rem] border-b border-r border-line p-1.5 text-left align-top sm:min-h-[6.2rem] ${
                    day.inMonth ? "bg-surface" : "bg-paper-deep/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center px-1 text-[11px] tabular-nums ${
                        isToday
                          ? "bg-accent font-semibold text-white"
                          : day.inMonth
                            ? "text-ink"
                            : "text-muted/60"
                      }`}
                    >
                      {day.date.getUTCDate()}
                    </span>
                    {dayEvents.length > 1 && (
                      <span className="text-[9px] tabular-nums text-muted">{dayEvents.length}</span>
                    )}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 2).map((event) => (
                      <p
                        key={event.id}
                        className="flex items-start gap-1 text-[9.5px] leading-snug text-ink-soft sm:text-[10.5px]"
                        title={`${event.title} · ${regionLabel[locale][event.region]} · ${kindLabel[locale][event.kind]}`}
                      >
                        <span
                          className={`mt-1 h-1.5 w-1.5 shrink-0 ${kindMark[event.kind] ?? "bg-muted"}`}
                          aria-hidden="true"
                        />
                        <span className="line-clamp-2">{event.title}</span>
                      </p>
                    ))}
                    {dayEvents.length > 2 && (
                      <p className="pl-2.5 text-[9px] text-muted">
                        +{dayEvents.length - 2}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-sans text-[10.5px] uppercase tracking-[0.1em] text-muted">
            <span className="font-semibold">{dict.calendar.legend}</span>
            <span className="inline-flex items-center gap-1.5 normal-case tracking-normal">
              <span className="h-1.5 w-1.5 bg-accent" /> {kindLabel[locale].HOLIDAY}
            </span>
            <span className="inline-flex items-center gap-1.5 normal-case tracking-normal">
              <span className="h-1.5 w-1.5 bg-jade" /> {kindLabel[locale].FESTIVAL}
            </span>
            <span className="inline-flex items-center gap-1.5 normal-case tracking-normal">
              <span className="h-1.5 w-1.5 bg-ink-soft" /> {kindLabel[locale].OBSERVANCE}
            </span>
          </div>

          <p className="mt-4 border-l-2 border-line-strong pl-3 text-[11.5px] leading-relaxed text-muted">
            {dict.calendar.lunarNote}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-[11px] text-muted">
            <span className="uppercase tracking-[0.12em]">
              {locale === "ne" ? "सब्स्क्राइब (.ics)" : locale === "de" ? "Abo (.ics)" : "Subscribe (.ics)"} · {grid.year}
            </span>
            <a
              href={`/api/calendar?year=${grid.year}`}
              className="text-ink-soft underline decoration-line-strong underline-offset-2 transition hover:text-accent hover:decoration-accent"
            >
              {dict.calendar.all}
            </a>
            {regionOrder.map((option) => (
              <a
                key={option}
                href={`/api/calendar?region=${option}&year=${grid.year}`}
                className="text-ink-soft underline decoration-line-strong underline-offset-2 transition hover:text-accent hover:decoration-accent"
              >
                {regionLabel[locale][option]}
              </a>
            ))}
          </div>

          <div className="mt-9">
            <SectionHeading label={`${dict.calendar.upcoming} · ${dict.calendar.bs}`} />
            {upcoming.length > 0 ? (
              <ul>
                {upcoming.map((event) => (
                  <li key={event.id} className="flex items-start gap-4 border-b border-line py-3 last:border-b-0">
                    <div className="w-12 shrink-0">
                      <p className="font-serif text-[1.35rem] leading-none tabular-nums text-ink">
                        {Number(event.dateKey.slice(8, 10))}
                      </p>
                      <p className="mt-0.5 font-sans text-[9.5px] uppercase tracking-[0.1em] text-muted">
                        {new Intl.DateTimeFormat(htmlLang[locale], {
                          month: "short",
                          timeZone: "UTC",
                        }).format(new Date(`${event.dateKey}T00:00:00.000Z`))}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-[1.05rem] leading-snug text-ink">{event.title}</p>
                      <p className="mt-0.5 font-sans text-[10.5px] uppercase tracking-[0.09em] text-muted">
                        {regionLabel[locale][event.region]} · {kindLabel[locale][event.kind]}
                        {event.managed ? ` · ${dict.calendar.community}` : ""} · {countdownLabel(event.dateKey)}
                      </p>
                      {event.note && (
                        <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{event.note}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t border-line py-4 text-[12.5px] text-muted">{dict.calendar.noEvents}</p>
            )}
          </div>
        </section>

        <aside className="space-y-7">
          <div className="border-t border-ink pt-3">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {dict.calendar.today}
            </p>
            <p className="mt-1.5 font-serif text-[1.2rem] leading-tight text-ink">
              {formatDate(new Date(), locale)}
            </p>
            <p className="mt-0.5 text-[12px] text-muted">
              {dict.calendar.bs}: <span lang={locale === "ne" ? "ne" : undefined}>{bs.long}</span>
            </p>
            <p className="mt-0.5 font-sans text-[10.5px] tabular-nums text-muted">{bs.numeric}</p>
          </div>

          <BsDateConverter
            locale={locale}
            labels={dict.calendar.bsConverter}
            todayAd={today}
            todayBs={bs.numeric}
            initialResult={bs.long}
          />

          <TimeBridge locale={locale} labels={dict.timeBridge} />

          <WorldClocks locale={locale} title={dict.calendar.worldClocks} />

          <WeatherPanel initial={weather} locale={locale} labels={dict.weather} />

          {user ? (
            <CommunityEventForm
              labels={{
                title: dict.community.title,
                lead: dict.community.lead,
                date: dict.community.date,
                region: dict.community.region,
                kind: dict.community.kind,
                eventTitle: dict.community.eventTitle,
                note: dict.community.note,
                submit: dict.community.submit,
                pending: dict.community.submit,
              }}
            />
          ) : (
            <div className="border-t border-line pt-3">
              <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                {dict.community.title}
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                {dict.community.lead}
              </p>
              <Link
                href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/calendar`)}`}
                className="mt-2 inline-block border-b border-accent pb-0.5 font-sans text-[11px] uppercase tracking-[0.1em] text-accent transition hover:text-accent-dark"
              >
                {dict.community.signIn} →
              </Link>
            </div>
          )}

          <div className="border-t border-line pt-3">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              {dict.calendar.community}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              {dict.calendar.source}: {locale === "ne" ? "नेपाल सरकार, काठमाडौं" : "Nepal Government"} ·{" "}
              {locale === "de" ? "Bundesländer" : "German states"} · UN
            </p>
          </div>
        </aside>
      </div>

      <Reveal>
        <YearGlance
          year={grid.year}
          locale={locale}
          weekStartsOn={weekStartsOn}
          byDay={yearByDay}
          selectedMonth={month}
          region={region}
          label={dict.calendar.yearView}
        />
      </Reveal>
    </div>
  );
}
