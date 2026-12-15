import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { defaultLocale, isLocale, type Locale } from "@/lib/i18n";
import { readingMinutes, toPlainText } from "@/lib/markdown";
import {
  makeSnippet,
  matchedTerms,
  scoreRelated,
  scoreSearch,
  suggestTerms,
  tokenize,
  type RelatedDoc,
  type SearchDoc,
} from "@/lib/discovery";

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

/** Topic stories with their tag slugs — used to group the Culture desk by theme. */
export async function getTopicArticlesWithTags(topicSlug: string, locale: Locale, take = 40) {
  const articles = await db.article.findMany({
    where: publishedWhere(locale, { topic: { slug: topicSlug } }),
    include: articleInclude,
    orderBy: { publishedAt: "desc" },
    take,
  });

  return articles
    .map((article) => {
      const card = toCard(article, locale);
      if (!card) return null;
      return { card, tags: article.tags.map((entry) => entry.tag.slug) };
    })
    .filter(Boolean) as { card: ArticleCardData; tags: string[] }[];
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

export type SearchHit = ArticleCardData & {
  score: number;
  snippet: string;
  matchedTerms: string[];
};

function toSearchDoc(article: ArticleWithRelations, locale: Locale): { doc: SearchDoc; body: string } | null {
  const translation = resolveTranslation(article, locale);
  if (!translation) return null;
  return {
    body: translation.body,
    doc: {
      title: translation.title,
      summary: translation.summary,
      body: translation.body,
      topicNames: article.topic
        ? [article.topic.nameEn, article.topic.nameNe, article.topic.nameDe].filter(Boolean)
        : [],
      tagNames: article.tags.map((entry) => entry.tag.name),
      authorName: article.author.name,
      otherTitles: article.translations
        .filter((entry) => entry.locale !== translation.locale)
        .map((entry) => entry.title),
    },
  };
}

/**
 * Ranked search: every query token must match (exact, prefix, or fuzzy with
 * edit-distance tolerance) in the title, summary, body, tags, topic or author.
 * Title/tag matches weigh most; results sort by score, then recency.
 */
export async function searchArticles(query: string, locale: Locale, take = 20): Promise<SearchHit[]> {
  const q = query.trim();
  if (!q) return [];

  const pool = await db.article.findMany({
    where: publishedWhere(locale),
    include: articleInclude,
    orderBy: { publishedAt: "desc" },
    take: 500,
  });

  const hits: SearchHit[] = [];
  for (const article of pool) {
    const prepared = toSearchDoc(article, locale);
    if (!prepared) continue;
    const score = scoreSearch(prepared.doc, q);
    if (score <= 0) continue;
    const card = toCard(article, locale);
    if (!card) continue;
    hits.push({
      ...card,
      score,
      snippet: makeSnippet(toPlainText(prepared.body, 4000), q),
      matchedTerms: matchedTerms(prepared.doc, q),
    });
  }

  hits.sort((a, b) => b.score - a.score || b.publishedAt.getTime() - a.publishedAt.getTime());
  return hits.slice(0, take);
}

/** Most-used tags on published stories — shown as discovery chips. */
export async function getPopularTags(limit = 8): Promise<string[]> {
  const rows = await db.articleTag.findMany({
    where: { article: { status: "PUBLISHED", demo: false, publishedAt: { lte: new Date() } } },
    include: { tag: true },
    take: 1000,
  });
  const counts = new Map<string, number>();
  for (const row of rows) counts.set(row.tag.name, (counts.get(row.tag.name) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([name]) => name);
}

/** “Did you mean” suggestions from title/tag vocabulary. */
export async function suggestSearchTerm(query: string, locale: Locale): Promise<string[]> {
  const pool = await db.article.findMany({
    where: publishedWhere(locale),
    select: {
      translations: { select: { title: true } },
      tags: { select: { tag: { select: { name: true } } } },
      topic: { select: { nameEn: true, nameNe: true, nameDe: true } },
    },
    orderBy: { publishedAt: "desc" },
    take: 200,
  });
  const vocabulary: string[] = [];
  for (const article of pool) {
    for (const translation of article.translations) vocabulary.push(...tokenize(translation.title));
    for (const entry of article.tags) vocabulary.push(...tokenize(entry.tag.name));
    if (article.topic) {
      vocabulary.push(
        ...tokenize(article.topic.nameEn),
        ...tokenize(article.topic.nameNe),
        ...tokenize(article.topic.nameDe),
      );
    }
  }
  return suggestTerms(query, vocabulary);
}

/**
 * Scored recommendations: same topic, shared tags, same author, recency and
 * popularity. Falls back to most-viewed stories so the rail is never empty
 * when related candidates are scarce.
 */
export async function getRelatedArticles(
  seed: ArticleWithRelations,
  locale: Locale,
  limit = 3,
): Promise<ArticleCardData[]> {
  const seedDoc: RelatedDoc = {
    topicId: seed.topicId,
    tagIds: seed.tags.map((entry) => entry.tagId),
    authorId: seed.authorId,
    publishedAt: seed.publishedAt ?? new Date(),
    views: seed.views,
    hasLocale: true,
  };

  const conditions: Prisma.ArticleWhereInput[] = [{ authorId: seed.authorId }];
  if (seed.topicId) conditions.push({ topicId: seed.topicId });
  if (seedDoc.tagIds.length) conditions.push({ tags: { some: { tagId: { in: seedDoc.tagIds } } } });

  const now = new Date();
  const pool = await db.article.findMany({
    where: publishedWhere(locale, { id: { not: seed.id }, OR: conditions }),
    include: articleInclude,
    orderBy: { publishedAt: "desc" },
    take: 60,
  });

  const scored = pool
    .map((candidate) => ({
      candidate,
      score: scoreRelated(
        seedDoc,
        {
          topicId: candidate.topicId,
          tagIds: candidate.tags.map((entry) => entry.tagId),
          authorId: candidate.authorId,
          publishedAt: candidate.publishedAt ?? now,
          views: candidate.views,
          hasLocale: candidate.translations.some(
            (entry) => entry.locale === locale || entry.locale === defaultLocale,
          ),
        },
        now,
      ),
    }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.candidate.publishedAt?.getTime() ?? 0) - (a.candidate.publishedAt?.getTime() ?? 0),
    );

  const related = scored
    .slice(0, limit)
    .map((entry) => toCard(entry.candidate, locale))
    .filter(Boolean) as ArticleCardData[];

  if (related.length < limit) {
    const excludeIds = [seed.id, ...related.map((card) => card.id)];
    const trending = await db.article.findMany({
      where: publishedWhere(locale, { id: { notIn: excludeIds } }),
      include: articleInclude,
      orderBy: [{ views: "desc" }, { publishedAt: "desc" }],
      take: limit - related.length,
    });
    related.push(
      ...(trending.map((item) => toCard(item, locale)).filter(Boolean) as ArticleCardData[]),
    );
  }

  return related;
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

  const availableLocales = article.translations.map((t) => t.locale).filter(isLocale);
  const related = await getRelatedArticles(article, locale, 3);

  return {
    article,
    translation,
    readingMinutes: readingMinutes(translation.body),
    related,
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
