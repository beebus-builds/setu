import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { defaultLocale, isLocale, type Locale } from "@/lib/i18n";
import { readingMinutes, toPlainText } from "@/lib/markdown";

export type ArticleWithRelations = Prisma.ArticleGetPayload<{
  include: {
    translations: true;
    topic: true;
    author: true;
    tags: { include: { tag: true } };
  };
}>;

const articleInclude = {
  translations: true,
  topic: true,
  author: true,
  tags: { include: { tag: true } },
} satisfies Prisma.ArticleInclude;

export type ResolvedTranslation = {
  title: string;
  summary: string;
  body: string;
  seoTitle: string | null;
  seoDescription: string | null;
  locale: Locale;
  usedFallback: boolean;
};

/**
 * Picks the requested edition, falling back to English (then any edition) so a
 * breaking story is readable everywhere while translations catch up.
 */
export function resolveTranslation(
  article: ArticleWithRelations,
  locale: Locale,
): ResolvedTranslation | null {
  const exact = article.translations.find((t) => t.locale === locale);
  const fallback =
    article.translations.find((t) => t.locale === defaultLocale) ?? article.translations[0];
  const chosen = exact ?? fallback;
  if (!chosen) return null;

  const chosenLocale = isLocale(chosen.locale) ? chosen.locale : defaultLocale;

  return {
    title: chosen.title,
    summary: chosen.summary,
    body: chosen.body,
    seoTitle: chosen.seoTitle,
    seoDescription: chosen.seoDescription,
    locale: chosenLocale,
    usedFallback: !exact,
  };
}

export type TopicView = {
  id: string;
  slug: string;
  name: string;
  blurb: string | null;
  articleCount: number;
};

export function topicName(
  topic: { nameEn: string; nameNe: string; nameDe: string } | null,
  locale: Locale,
) {
  if (!topic) return null;
  return locale === "ne" ? topic.nameNe : locale === "de" ? topic.nameDe : topic.nameEn;
}

export function topicBlurb(
  topic: { blurbEn: string | null; blurbNe: string | null; blurbDe: string | null } | null,
  locale: Locale,
) {
  if (!topic) return null;
  return locale === "ne" ? topic.blurbNe : locale === "de" ? topic.blurbDe : topic.blurbEn;
}

export type ArticleCardData = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  coverImage: string | null;
  coverCredit: string | null;
  publishedAt: Date;
  readingMinutes: number;
  usedFallback: boolean;
  topic: { slug: string; name: string } | null;
  author: { name: string };
};

export function toCard(article: ArticleWithRelations, locale: Locale): ArticleCardData | null {
  const translation = resolveTranslation(article, locale);
  if (!translation || !article.publishedAt) return null;

  return {
    id: article.id,
    slug: article.slug,
    title: translation.title,
    summary: translation.summary || toPlainText(translation.body, 180),
    coverImage: article.coverImage,
    coverCredit: article.coverCredit,
    publishedAt: article.publishedAt,
    readingMinutes: readingMinutes(translation.body),
    usedFallback: translation.usedFallback,
    topic: article.topic
      ? { slug: article.topic.slug, name: topicName(article.topic, locale) ?? "" }
      : null,
    author: { name: article.author.name },
  };
}

/** Demo/sample rows exist for the newsroom but are never part of the public site. */
const publishedWhere = (locale: Locale, extra: Prisma.ArticleWhereInput = {}): Prisma.ArticleWhereInput => ({
  status: "PUBLISHED",
  demo: false,
  publishedAt: { lte: new Date() },
  translations: { some: { locale: { in: [locale, defaultLocale] } } },
  ...extra,
});

export async function getLatestArticles(locale: Locale, take = 9, skip = 0) {
  const articles = await db.article.findMany({
    where: publishedWhere(locale),
    include: articleInclude,
    orderBy: { publishedAt: "desc" },
    take,
    skip,
  });
  return articles.map((article) => toCard(article, locale)).filter(Boolean) as ArticleCardData[];
}

export async function countPublishedArticles(locale: Locale, extra: Prisma.ArticleWhereInput = {}) {
  return db.article.count({ where: publishedWhere(locale, extra) });
}

export async function getFeaturedArticle(locale: Locale) {
  const article =
    (await db.article.findFirst({
      where: publishedWhere(locale, { featured: true }),
      include: articleInclude,
      orderBy: { publishedAt: "desc" },
    })) ??
    (await db.article.findFirst({
      where: publishedWhere(locale),
      include: articleInclude,
      orderBy: { publishedAt: "desc" },
    }));

  return article ? toCard(article, locale) : null;
}

export async function getTopics(locale: Locale): Promise<TopicView[]> {
  const topics = await db.topic.findMany({
    orderBy: [{ order: "asc" }, { nameEn: "asc" }],
    include: {
      _count: { select: { articles: { where: { status: "PUBLISHED", demo: false } } } },
    },
  });

  return topics.map((topic) => ({
    id: topic.id,
    slug: topic.slug,
    name: topicName(topic, locale) ?? topic.nameEn,
    blurb: topicBlurb(topic, locale),
    articleCount: topic._count.articles,
  }));
}

export async function getTopicBySlug(slug: string, locale: Locale): Promise<TopicView | null> {
  const topic = await db.topic.findUnique({
    where: { slug },
    include: { _count: { select: { articles: { where: { status: "PUBLISHED", demo: false } } } } },
  });
  if (!topic) return null;
  return {
    id: topic.id,
    slug: topic.slug,
    name: topicName(topic, locale) ?? topic.nameEn,
    blurb: topicBlurb(topic, locale),
    articleCount: topic._count.articles,
  };
}

export async function getArticlesForTopic(slug: string, locale: Locale, take = 12, skip = 0) {
  const articles = await db.article.findMany({
    where: publishedWhere(locale, { topic: { slug } }),
    include: articleInclude,
    orderBy: { publishedAt: "desc" },
    take,
    skip,
  });
  return articles.map((article) => toCard(article, locale)).filter(Boolean) as ArticleCardData[];
}

export async function getArticlesByTag(slug: string, locale: Locale, take = 12) {
  const articles = await db.article.findMany({
    where: publishedWhere(locale, { tags: { some: { tag: { slug } } } }),
    include: articleInclude,
    orderBy: { publishedAt: "desc" },
    take,
  });
  return articles.map((article) => toCard(article, locale)).filter(Boolean) as ArticleCardData[];
}

export async function searchArticles(query: string, locale: Locale, take = 20) {
  const q = query.trim();
  if (!q) return [];

  const articles = await db.article.findMany({
    where: publishedWhere(locale, {
      OR: [
        { translations: { some: { title: { contains: q } } } },
        { translations: { some: { summary: { contains: q } } } },
        { translations: { some: { body: { contains: q } } } },
      ],
    }),
    include: articleInclude,
    orderBy: { publishedAt: "desc" },
    take,
  });

  // SQLite `contains` is case-sensitive for non-ASCII; broaden with an
  // in-memory filter so "nepal" finds "Nepal" reliably.
  const lowered = q.toLocaleLowerCase();
  const broadened = await db.article.findMany({
    where: publishedWhere(locale),
    include: articleInclude,
    orderBy: { publishedAt: "desc" },
    take: 100,
  });

  const matched = new Map<string, ArticleWithRelations>();
  for (const article of [...articles, ...broadened]) {
    const translation = resolveTranslation(article, locale);
    const haystack = [
      ...article.translations.flatMap((t) => [t.title, t.summary, t.body]),
      article.topic?.nameEn ?? "",
      article.author.name,
    ]
      .join(" ")
      .toLocaleLowerCase();
    if (translation && haystack.includes(lowered)) matched.set(article.id, article);
  }

  return [...matched.values()]
    .map((article) => toCard(article, locale))
    .filter(Boolean)
    .slice(0, take) as ArticleCardData[];
}

export async function getArticleDetail(slug: string, locale: Locale) {
  const article = await db.article.findFirst({
    where: { slug, status: "PUBLISHED", demo: false, publishedAt: { lte: new Date() } },
    include: {
      ...articleInclude,
      comments: {
        where: { status: "APPROVED" },
        include: { user: { select: { name: true, avatarUrl: true, role: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!article) return null;
  const translation = resolveTranslation(article, locale);
  if (!translation) return null;

  const [related, availableLocales] = await Promise.all([
    article.topicId
      ? db.article.findMany({
          where: publishedWhere(locale, {
            topicId: article.topicId,
            id: { not: article.id },
          }),
          include: articleInclude,
          orderBy: { publishedAt: "desc" },
          take: 3,
        })
      : Promise.resolve([]),
    Promise.resolve(article.translations.map((t) => t.locale).filter(isLocale)),
  ]);

  return {
    article,
    translation,
    readingMinutes: readingMinutes(translation.body),
    related: related.map((item) => toCard(item, locale)).filter(Boolean) as ArticleCardData[],
    availableLocales,
    comments: article.comments,
  };
}

export async function incrementViews(id: string) {
  // Best effort: a reader should never see an error because analytics failed.
  await db.article.update({ where: { id }, data: { views: { increment: 1 } } }).catch(() => undefined);
}

export async function getSavedArticles(userId: string, locale: Locale) {
  const bookmarks = await db.bookmark.findMany({
    where: { userId },
    include: { article: { include: articleInclude } },
    orderBy: { createdAt: "desc" },
  });

  return bookmarks
    .map(({ article }) => toCard(article, locale))
    .filter(Boolean) as ArticleCardData[];
}

export async function isArticleSaved(userId: string, articleId: string) {
  const found = await db.bookmark.findUnique({
    where: { userId_articleId: { userId, articleId } },
    select: { articleId: true },
  });
  return Boolean(found);
}

export async function getTagSlugsForArticle(articleId: string) {
  const tags = await db.articleTag.findMany({
    where: { articleId },
    include: { tag: true },
  });
  return tags.map(({ tag }) => ({ slug: tag.slug, name: tag.name }));
}
