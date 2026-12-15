import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, localeNames, locales } from "@/lib/i18n";
import { getTopics } from "@/lib/articles";
import type { Locale } from "@/lib/i18n";
import { sections, sectionPath } from "@/lib/sections";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const dict = getDictionary(raw);
  return {
    title: dict.topics.title,
    description: dict.topics.subtitle,
    alternates: {
      canonical: `/${raw}/topics`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}/topics`])),
    },
  };
}

export default async function TopicsPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const topics = await getTopics(locale);

  const byCount = [...topics].sort((a, b) => b.articleCount - a.articleCount);
  const known = new Set(sections.map((section) => section.topic));

  return (
    <div className="wrap py-8 lg:py-10">
      <header className="max-w-[60ch] border-b border-ink pb-5">
        <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent">
          {dict.nav.topics}
        </p>
        <h1 className="mt-2 font-serif text-[2.5rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink sm:text-[3rem]">
          {dict.topics.title}
        </h1>
        <p className="mt-3 font-serif text-[1.05rem] leading-[1.5] text-ink-soft">{dict.topics.subtitle}</p>
      </header>

      {/* The desks — the way the paper itself is organised. */}
      <section className="mt-8" aria-label={dict.nav.topics}>
        <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          {locale === "ne" ? "डेस्क" : locale === "de" ? "Ressorts" : "Desks"}
        </h2>
        <div className="mt-3 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => {
            const topic = topics.find((entry) => entry.slug === section.topic);
            return (
              <Link
                key={section.slug}
                href={sectionPath(locale, section.slug)}
                className="group flex items-baseline justify-between gap-4 border-b border-line py-2.5 transition-colors hover:border-ink"
              >
                <span className="font-serif text-[1.15rem] text-ink transition-colors group-hover:text-accent">
                  {section.name[locale]}
                </span>
                <span className="font-sans text-[10.5px] uppercase tracking-[0.1em] text-muted">
                  {topic?.articleCount ?? 0}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Every topic in the database, including the ones filed by hand. */}
      {byCount.length > 0 && (
        <section className="mt-10" aria-label={dict.topics.title}>
          <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            {locale === "ne" ? "सबै विषय" : locale === "de" ? "Alle Themen" : "All topics"}
          </h2>
          <ul className="mt-3 max-w-3xl">
            {byCount.map((topic) => (
              <li key={topic.slug} className="border-b border-line">
                <Link
                  href={`/${locale}/topics/${topic.slug}`}
                  className="group flex items-baseline justify-between gap-4 py-2.5"
                >
                  <span className="min-w-0">
                    <span className="font-serif text-[1.08rem] text-ink transition-colors group-hover:text-accent">
                      {topic.name}
                    </span>
                    {!known.has(topic.slug) && (
                      <span className="ml-2 font-sans text-[9.5px] uppercase tracking-[0.1em] text-muted">
                        {locale === "ne" ? "विषय" : locale === "de" ? "Thema" : "topic"}
                      </span>
                    )}
                    {topic.blurb && (
                      <span className="mt-0.5 block max-w-[70ch] truncate text-[12px] text-muted">
                        {topic.blurb}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-sans text-[10.5px] tabular-nums text-muted">
                    {topic.articleCount}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 font-sans text-[11px] uppercase tracking-[0.1em] text-muted">
        {localeNames[locale]} ·{" "}
        {locales
          .filter((option) => option !== locale)
          .map((option, index) => (
            <span key={option}>
              {index > 0 && " · "}
              <Link href={`/${option}/topics`} hrefLang={option} className="hover:text-accent">
                {localeNames[option]}
              </Link>
            </span>
          ))}
      </p>
    </div>
  );
}
