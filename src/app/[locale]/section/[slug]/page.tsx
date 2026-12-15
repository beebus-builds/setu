import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, locales } from "@/lib/i18n";
import {
  countPublishedArticles,
  getArticlesForTopic,
  getTopicBySlug,
  getTopics,
} from "@/lib/articles";
import { getSection, sectionBlurb, sectionName, sectionPath, sections } from "@/lib/sections";
import ArticleCard from "@/components/ArticleCard";
import Pagination from "@/components/Pagination";
import EmptyState from "@/components/EmptyState";
import { absoluteUrl } from "@/lib/format";
import { htmlLang } from "@/lib/i18n";
import { breadcrumbGraph, jsonLdString, websiteId } from "@/lib/seo";

const PAGE_SIZE = 40;

export const revalidate = 3600;

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) return {};
  const section = getSection(slug);
  if (!section) return {};
  return {
    title: sectionName(section, raw),
    description: sectionBlurb(section, raw),
    alternates: {
      canonical: sectionPath(raw, slug),
      languages: Object.fromEntries(locales.map((option) => [option, sectionPath(option, slug)])),
    },
  };
}

export default async function SectionPage({ params, searchParams }: PageProps) {
  const [{ locale: raw, slug }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);
  const section = getSection(slug);
  if (!section) notFound();
  // Culture has its own hub at /culture; keep a single canonical address.
  if (slug === "culture") redirect(sectionPath(locale, "culture"));

  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const topic = await getTopicBySlug(section.topic, locale);

  const [articles, total, topics] = await Promise.all([
    getArticlesForTopic(section.topic, locale, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    countPublishedArticles(locale, { topic: { slug: section.topic } }),
    getTopics(locale),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const name = sectionName(section, locale);
  const blurb = sectionBlurb(section, locale);

  const [lead, ...rest] = articles;
  const secondary = rest.slice(0, 2);
  const remaining = rest.slice(2);

  const collectionGraph = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description: blurb,
    url: absoluteUrl(sectionPath(locale, slug)),
    inLanguage: htmlLang[locale],
    isPartOf: { "@id": websiteId },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: total,
      itemListElement: articles.map((article, index) => ({
        "@type": "ListItem",
        position: (page - 1) * PAGE_SIZE + index + 1,
        url: absoluteUrl(`/${locale}/news/${article.slug}`),
        name: article.title,
      })),
    },
  };

  const breadcrumbs = breadcrumbGraph([
    { name: dict.brand, path: `/${locale}` },
    { name, path: sectionPath(locale, slug) },
  ]);

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(collectionGraph) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }} />

      <div className="wrap py-8 lg:py-10">
        <nav className="font-sans text-[11px] uppercase tracking-[0.1em] text-muted">
          <Link href={`/${locale}`} className="hover:text-accent">
            {dict.nav.home}
          </Link>
          {" / "}
          <span className="text-ink-soft">{name}</span>
        </nav>

        <header className="mt-3 grid gap-4 border-b border-ink pb-5 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-end">
          <div>
            <h1 className="font-serif text-[2.6rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink sm:text-[3.2rem]">
              {name}
            </h1>
            <p className="mt-2 max-w-[62ch] font-serif text-[1.08rem] leading-[1.5] text-ink-soft">{blurb}</p>
          </div>
          <p className="font-sans text-[11px] uppercase tracking-[0.12em] text-muted lg:text-right">
            {total} {locale === "de" ? "Beiträge" : locale === "ne" ? "रिपोर्ट" : "stories"}
            {topic?.articleCount === 0 ? ` · ${dict.ui.noResults}` : ""}
          </p>
        </header>

        <nav
          aria-label={dict.nav.topics}
          className="no-scrollbar flex gap-5 overflow-x-auto border-b border-line py-2 font-sans text-[11px] uppercase tracking-[0.1em]"
        >
          {sections.map((item) => (
            <Link
              key={item.slug}
              href={sectionPath(locale, item.slug)}
              aria-current={item.slug === slug ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap transition ${
                item.slug === slug ? "font-semibold text-accent" : "text-muted hover:text-ink"
              }`}
            >
              {item.name[locale]}
            </Link>
          ))}
        </nav>

        {articles.length === 0 ? (
          <div className="mt-8 border-t border-line pt-6">
            <EmptyState
              title={dict.ui.noResults}
              hint={blurb}
              locale={locale}
              action={{ href: `/${locale}/news`, label: dict.ui.allNews }}
            />
          </div>
        ) : (
          <>
            <div className="mt-8">
              {lead && <ArticleCard article={lead} locale={locale} dict={dict} variant="hero" />}
            </div>

            {secondary.length > 0 && (
              <div className="mt-10 grid gap-8 border-t border-ink pt-6 sm:grid-cols-2">
                {secondary.map((article) => (
                  <ArticleCard key={article.id} article={article} locale={locale} dict={dict} variant="list" />
                ))}
              </div>
            )}

            {remaining.length > 0 && (
              <div className="mt-10 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
                {remaining.map((article) => (
                  <div key={article.id} className="pb-8">
                    <ArticleCard article={article} locale={locale} dict={dict} />
                  </div>
                ))}
              </div>
            )}

            <Pagination
              page={Math.min(page, totalPages)}
              totalPages={totalPages}
              basePath={sectionPath(locale, slug)}
            />
          </>
        )}

        {topics.length > 0 && (
          <p className="mt-10 border-t border-line pt-4 font-sans text-[11px] uppercase tracking-[0.1em] text-muted">
            <Link href={`/${locale}/topics`} className="text-accent hover:text-accent-dark">
              {dict.nav.topics} →
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
