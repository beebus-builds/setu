import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, localeNames, locales } from "@/lib/i18n";
import { getTopics } from "@/lib/articles";
import { absoluteUrl } from "@/lib/format";
import { breadcrumbGraph, jsonLdString, organizationId } from "@/lib/seo";
import { htmlLang } from "@/lib/i18n";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  const dict = getDictionary(raw);
  return {
    title: dict.about.title,
    description: dict.seo.description,
    alternates: {
      canonical: `/${raw}/about`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}/about`])),
    },
  };
}

export default async function AboutPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);
  const topics = await getTopics(locale);

  const aboutGraph = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: dict.about.title,
    description: dict.about.lead,
    url: absoluteUrl(`/${locale}/about`),
    inLanguage: htmlLang[locale],
    mainEntity: { "@id": organizationId },
    isPartOf: { "@type": "WebSite", name: dict.brand, url: absoluteUrl(`/${locale}`) },
  };
  const breadcrumbs = breadcrumbGraph([
    { name: dict.brand, path: `/${locale}` },
    { name: dict.about.title, path: `/${locale}/about` },
  ]);

  return (
    <div className="wrap max-w-4xl py-10 lg:py-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(aboutGraph) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }} />
      <header className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          {dict.footer.about}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight text-ink sm:text-5xl">
          {dict.about.title}
        </h1>
        <p className="mt-4 font-serif text-xl leading-relaxed text-ink-soft">{dict.about.lead}</p>
      </header>

      <div className="mt-10 grid gap-10 border-t border-line pt-8 md:grid-cols-[1fr_15rem]">
        <div className="space-y-5 text-[15px] leading-relaxed text-ink-soft">
          <p>{dict.about.body1}</p>
          <p>{dict.about.body2}</p>

          <div className="rounded-xl bg-paper-deep/70 p-5">
            <h2 className="font-serif text-xl font-semibold text-ink">{dict.about.standardsTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{dict.about.standards}</p>
          </div>

          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">{dict.about.contactTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{dict.about.contact}</p>
            <a
              href="mailto:editorial@setu.news"
              className="mt-2 inline-block text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              editorial@setu.news
            </a>
          </div>
        </div>

        <aside className="space-y-8 text-sm">
          <div>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              {dict.footer.languages}
            </h2>
            <ul className="mt-3 space-y-2">
              {locales.map((option) => (
                <li key={option}>
                  <Link
                    href={`/${option}/about`}
                    hrefLang={option}
                    className={`transition hover:text-accent ${
                      option === locale ? "font-semibold text-ink" : "text-ink-soft"
                    }`}
                  >
                    {localeNames[option]}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              {dict.footer.sections}
            </h2>
            <ul className="mt-3 space-y-2">
              {topics.map((topic) => (
                <li key={topic.slug}>
                  <Link
                    href={`/${locale}/topics/${topic.slug}`}
                    className="text-ink-soft transition hover:text-accent"
                  >
                    {topic.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-ink p-4 text-paper">
            <p className="text-[10px] uppercase tracking-[0.2em] text-paper/40">
              {dict.brandNative} · {dict.brand}
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-paper/75">{dict.footer.note}</p>
            <p className="mt-2 text-[11px] text-paper/40">Kathmandu · Berlin</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
