import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/lib/i18n";
import {
  countPublishedArticles,
  getArticlesForTopic,
  getTopicBySlug,
  getTopics,
} from "@/lib/articles";
import ArticleCard from "@/components/ArticleCard";
import TopicPills from "@/components/TopicPills";
import Pagination from "@/components/Pagination";
import { absoluteUrl } from "@/lib/format";
import { htmlLang, locales } from "@/lib/i18n";
import { breadcrumbGraph, jsonLdString, websiteId } from "@/lib/seo";
import EmptyState from "@/components/EmptyState";

const PAGE_SIZE = 8;

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) return {};
  const topic = await getTopicBySlug(slug, raw);
  if (!topic) return {};
  return {
    title: topic.name,
    description: topic.blurb ?? getDictionary(raw).topics.subtitle,
    keywords: [topic.name, getDictionary(raw).seo.keywords.split(",")[0]?.trim() ?? "Setu"].filter(Boolean),
    alternates: {
      canonical: `/${raw}/topics/${slug}`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}/topics/${slug}`])),
    },
  };
}

export default async function TopicPage({ params, searchParams }: PageProps) {
  const [{ locale: raw, slug }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  const topic = await getTopicBySlug(slug, locale);
  if (!topic) notFound();

  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const [articles, total, topics] = await Promise.all([
    getArticlesForTopic(slug, locale, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    countPublishedArticles(locale, { topicId: topic.id }),
    getTopics(locale),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const collectionGraph = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: topic.name,
    description: topic.blurb ?? dict.topics.subtitle,
    url: absoluteUrl(`/${locale}/topics/${slug}`),
    inLanguage: htmlLang[locale],
    isPartOf: { "@id": websiteId },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: total,
      itemListElement: articles.map((article, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/${locale}/news/${article.slug}`),
        name: article.title,
      })),
    },
  };
  const breadcrumbs = breadcrumbGraph([
    { name: dict.brand, path: `/${locale}` },
    { name: dict.nav.topics, path: `/${locale}/topics` },
    { name: topic.name, path: `/${locale}/topics/${slug}` },
  ]);

  return (
    <div className="wrap max-w-4xl py-10 lg:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(collectionGraph) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }} />
      <nav className="font-sans text-[10.5px] uppercase tracking-[0.1em] text-muted">
        <a href={`/${locale}/topics`} className="hover:text-accent">
          {dict.nav.topics}
        </a>{" "}
        / <span className="text-ink-soft">{topic.name}</span>
      </nav>

      <header className="mt-3 border-b border-ink pb-4">
        <h1 className="font-serif text-[2.5rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink sm:text-[3rem]">{topic.name}</h1>
        {topic.blurb && (
          <p className="mt-2 max-w-[62ch] font-serif text-[1.05rem] leading-[1.5] text-ink-soft">{topic.blurb}</p>
        )}
        <p className="mt-2 font-sans text-[10.5px] uppercase tracking-[0.12em] text-muted">
          {total} {locale === "de" ? "Beiträge" : locale === "ne" ? "समाचार" : "stories"}
        </p>
      </header>

      <div className="mt-4 border-b border-line pb-2">
        <TopicPills
          topics={topics}
          locale={locale}
          activeSlug={topic.slug}
          allLabel={dict.ui.allNews}
        />
      </div>

      <div className="mt-4">
        {articles.length > 0 ? (
          articles.map((article) => (
            <ArticleCard key={article.id} article={article} locale={locale} dict={dict} variant="list" />
          ))
        ) : (
          <EmptyState
            title={dict.ui.noResults}
            hint={dict.topics.subtitle}
            locale={locale}
            action={{ href: `/${locale}/news`, label: dict.ui.allNews }}
          />
        )}
      </div>

      <Pagination
        page={Math.min(page, totalPages)}
        totalPages={totalPages}
        basePath={`/${locale}/topics/${slug}`}
      />
    </div>
  );
}
