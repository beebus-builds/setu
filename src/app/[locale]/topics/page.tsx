import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, localeNames, locales } from "@/lib/i18n";
import { getTopics } from "@/lib/articles";
import type { Locale } from "@/lib/i18n";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const dict = getDictionary(raw);
  return {
    title: dict.topics.title,
    description: dict.topics.subtitle,
    alternates: { canonical: `/${raw}/topics` },
  };
}

const accents: Record<string, string> = {
  nepal: "from-[#7c1d24] to-[#c2563f]",
  germany: "from-[#1d2a4a] to-[#4d6a9c]",
  diaspora: "from-[#14453b] to-[#4b8b74]",
  business: "from-[#4a3a12] to-[#a08442]",
  culture: "from-[#3b2340] to-[#8a5a86]",
  sport: "from-[#123a4a] to-[#3f8ba3]",
};

export default async function TopicsPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const topics = await getTopics(locale);

  return (
    <div className="wrap py-10 lg:py-14">
      <header className="max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          {dict.nav.news}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-ink sm:text-5xl">
          {dict.topics.title}
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">{dict.topics.subtitle}</p>
      </header>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((topic) => (
          <Link
            key={topic.slug}
            href={`/${locale}/topics/${topic.slug}`}
            className="group relative flex min-h-[9.5rem] flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br p-5 text-white shadow-sm transition hover:shadow-md"
          >
            <span
              className={`absolute inset-0 bg-gradient-to-br ${
                accents[topic.slug] ?? "from-[#2c2a28] to-[#6b625a]"
              } transition duration-500 group-hover:scale-105`}
              aria-hidden="true"
            />
            <span className="relative text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60">
              {topic.articleCount} {locale === "de" ? "Beiträge" : locale === "ne" ? "समाचार" : "stories"}
            </span>
            <span className="relative mt-8">
              <span className="block font-serif text-2xl font-semibold leading-tight">{topic.name}</span>
              {topic.blurb && (
                <span className="mt-1 line-clamp-2 block text-[12px] leading-relaxed text-white/75">
                  {topic.blurb}
                </span>
              )}
            </span>
          </Link>
        ))}
      </div>

      <p className="mt-10 text-xs text-muted">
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
