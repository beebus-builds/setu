import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/lib/i18n";
import {
  countPublishedArticles,
  getArticlesForTopic,
  getLatestArticles,
  getTopicBySlug,
  getTopics,
} from "@/lib/articles";
import ArticleCard from "@/components/ArticleCard";
import TopicPills from "@/components/TopicPills";
import Pagination from "@/components/Pagination";
import EmptyState from "@/components/EmptyState";
import Reveal from "@/components/Reveal";
import { absoluteUrl } from "@/lib/format";
import { htmlLang } from "@/lib/i18n";
import { breadcrumbGraph, jsonLdString, websiteId } from "@/lib/seo";
import { locales } from "@/lib/i18n";

const PAGE_SIZE = 8;

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ topic?: string; page?: string }>;
};

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) return {};
  const dict = getDictionary(raw);
  const topic = query.topic ? await getTopicBySlug(query.topic, raw) : null;

  return {
    title: topic ? `${topic.name} — ${dict.nav.news}` : dict.nav.news,
    description: topic?.blurb ?? dict.seo.description,
    keywords: dict.seo.keywords.split(",").map((word) => word.trim()).filter(Boolean),
    alternates: {
      canonical: topic ? `/${raw}/news?topic=${topic.slug}` : `/${raw}/news`,
      languages: Object.fromEntries(locales.map((option) => [option, `/${option}/news`])),
    },
  };
}

export default async function NewsPage({ params, searchParams }: PageProps) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const topic = query.topic ? await getTopicBySlug(query.topic, locale) : null;
  const filter = topic ? { topicId: topic.id } : {};

  const [articles, total, topics] = await Promise.all([
    topic
      ? getArticlesForTopic(topic.slug, locale, PAGE_SIZE, (page - 1) * PAGE_SIZE)
      : getLatestArticles(locale, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    countPublishedArticles(locale, filter),
    getTopics(locale),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const collectionGraph = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: topic ? topic.name : dict.nav.news,
    description: topic?.blurb ?? dict.seo.description,
    url: absoluteUrl(topic ? `/${locale}/news?topic=${topic.slug}` : `/${locale}/news`),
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
    { name: dict.nav.news, path: `/${locale}/news` },
  ]);

  return (
    <div className="wrap max-w-4xl py-10 lg:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(collectionGraph) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }} />
      <header className="border-b border-ink pb-4">
        <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent">
          {dict.nav.news}
        </p>
        <h1 className="mt-2 font-serif text-[2.5rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink sm:text-[3rem]">
          {topic ? topic.name : dict.ui.latest}
        </h1>
        <p className="mt-2 max-w-[62ch] font-serif text-[1.05rem] leading-[1.5] text-ink-soft">
          {topic?.blurb ??
            (locale === "ne"
              ? "ताजा समाचार र सम्पादकका छनोटहरू।"
              : locale === "de"
                ? "Aktuelle Nachrichten und Redaktionsauswahl."
                : "Latest news and editor's picks.")}
        </p>
      </header>

      <div className="mt-4 border-b border-line pb-2">
        <TopicPills
          topics={topics}
          locale={locale}
          activeSlug={topic?.slug}
          allLabel={dict.ui.allNews}
        />
      </div>

      <div className="mt-4">
        {articles.length > 0 ? (
          articles.map((article, index) => (
            <Reveal key={article.id} delay={Math.min(index, 5) * 55}>
              <ArticleCard article={article} locale={locale} dict={dict} variant="list" />
            </Reveal>
          ))
        ) : (
          <EmptyState
            title={dict.ui.noResults}
            hint={dict.search.empty}
            locale={locale}
            action={{ href: `/${locale}/news`, label: dict.ui.allNews }}
          />
        )}
      </div>

      <Pagination
        page={Math.min(page, totalPages)}
        totalPages={totalPages}
        basePath={`/${locale}/news`}
        searchParams={{ topic: topic?.slug }}
      />
    </div>
  );
}
