import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { after } from "next/server";
import { getDictionary } from "@/i18n/dictionaries";
import { htmlLang, isLocale, localeNames, locales, type Locale } from "@/lib/i18n";
import {
  getArticleDetail,
  getTagSlugsForArticle,
  incrementViews,
  isArticleSaved,
  topicName,
} from "@/lib/articles";
import { absolutize, breadcrumbGraph, jsonLdString, organizationId } from "@/lib/seo";
import { getCurrentUser } from "@/lib/auth";
import { absoluteUrl, formatDate, formatNumber, initials } from "@/lib/format";
import ArticleCard from "@/components/ArticleCard";
import ArticleTools, { type ArticleEdition } from "@/components/ArticleTools";
import BookmarkButton from "@/components/BookmarkButton";
import CommentSection from "@/components/CommentSection";
import ShareRow from "@/components/ShareRow";
import SectionHeading from "@/components/SectionHeading";
import { ClockIcon } from "@/components/icons";

type PageProps = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) return {};
  const detail = await getArticleDetail(slug, raw);
  if (!detail) return {};

  const { article, translation, availableLocales } = detail;
  const canonical = translation.usedFallback
    ? `/${translation.locale}/news/${article.slug}`
    : `/${raw}/news/${article.slug}`;

  const languages = Object.fromEntries(
    availableLocales.map((option) => [option, `/${option}/news/${article.slug}`]),
  );

  const section = topicName(article.topic, translation.locale) ?? undefined;
  const keywords = [
    ...article.tags.map((entry) => entry.tag.name),
    ...(section ? [section] : []),
    "Nepal news",
    "नेपाली समाचार",
    "Nachrichten Nepal",
  ];

  return {
    title: translation.seoTitle || translation.title,
    description: translation.seoDescription || translation.summary,
    keywords,
    authors: [{ name: article.author.name, url: `/${raw}/about` }],
    category: section,
    alternates: { canonical, languages },
    openGraph: {
      type: "article",
      title: translation.title,
      description: translation.summary,
      url: `/${raw}/news/${article.slug}`,
      locale: htmlLang[raw],
      alternateLocale: availableLocales
        .filter((option) => option !== raw)
        .map((option) => htmlLang[option]),
      publishedTime: article.publishedAt?.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      authors: [article.author.name],
      section,
      tags: keywords,
      images: article.coverImage
        ? [{ url: absolutize(article.coverImage) ?? article.coverImage, alt: translation.title }]
        : undefined,
    },
    twitter: {
      card: article.coverImage ? "summary_large_image" : "summary",
      title: translation.title,
      description: translation.summary,
      images: article.coverImage ? [absolutize(article.coverImage) ?? article.coverImage] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: PageProps) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  const detail = await getArticleDetail(slug, locale);
  if (!detail) notFound();

  const { article, translation, readingMinutes, related, availableLocales, comments } = detail;
  const user = await getCurrentUser();
  const saved = user ? await isArticleSaved(user.id, article.id) : false;
  const tags = await getTagSlugsForArticle(article.id);
  const path = `/${locale}/news/${article.slug}`;
  const shareUrl = absoluteUrl(path);

  const editions: ArticleEdition[] = article.translations
    .filter((t) => isLocale(t.locale))
    .map((t) => ({
      locale: t.locale as Locale,
      title: t.title,
      summary: t.summary,
      body: t.body,
      human: true,
    }));

  after(async () => {
    await incrementViews(article.id);
  });

  const section = topicName(article.topic, translation.locale) ?? undefined;
  const absolute = absoluteUrl(`/${translation.locale}/news/${article.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "@id": `${shareUrl}#article`,
    headline: translation.title,
    description: translation.summary,
    inLanguage: htmlLang[translation.locale],
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: article.author.name,
      url: absoluteUrl(`/${locale}/about`),
      ...(article.author.bio ? { description: article.author.bio } : {}),
    },
    publisher: {
      "@type": "NewsMediaOrganization",
      "@id": organizationId,
      name: "Setu",
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/favicon.svg"),
        width: 64,
        height: 64,
      },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": shareUrl },
    url: absolute,
    image: article.coverImage ? [absolutize(article.coverImage)] : undefined,
    articleSection: section,
    keywords: tags.map((tag) => tag.name).join(", ") || undefined,
    wordCount: translation.body.split(/\s+/).filter(Boolean).length,
    isAccessibleForFree: true,
    inPart: availableLocales.map((option) => absoluteUrl(`/${option}/news/${article.slug}`)),
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", ".speakable-summary"],
    },
  };

  const breadcrumbs = breadcrumbGraph([
    { name: dict.brand, path: `/${locale}` },
    { name: dict.nav.news, path: `/${locale}/news` },
    ...(article.topic
      ? [{ name: section ?? article.topic.slug, path: `/${locale}/topics/${article.topic.slug}` }]
      : []),
    { name: translation.title, path: `/${locale}/news/${article.slug}` },
  ]);

  const otherEditions = availableLocales.filter((option) => option !== locale);

  return (
    <div>
      <script
        type="application/ld+json"
        // JSON-LD is escaped so it cannot break out of the script tag.
        dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }}
      />

      <article className="wrap max-w-3xl pt-8 lg:pt-10">
        <nav className="text-[11px] text-muted">
          <Link href={`/${locale}/news`} className="hover:text-accent">
            {dict.nav.news}
          </Link>
          {article.topic && (
            <>
              {" / "}
              <Link href={`/${locale}/topics/${article.topic.slug}`} className="hover:text-accent">
                {locale === "ne"
                  ? article.topic.nameNe
                  : locale === "de"
                    ? article.topic.nameDe
                    : article.topic.nameEn}
              </Link>
            </>
          )}
        </nav>

        <div className="mt-4">
          <ArticleTools
            editions={editions}
            sourceLocale={translation.locale}
            uiLocale={locale}
            slug={article.slug}
            sourceUpdatedAt={article.updatedAt.toISOString()}
            badges={
              <>
                {article.demo && (
                  <span className="rounded-sm border border-line px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {dict.article.demo}
                  </span>
                )}
                {article.topic && (
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-accent">
                    {locale === "ne"
                      ? article.topic.nameNe
                      : locale === "de"
                        ? article.topic.nameDe
                        : article.topic.nameEn}
                  </span>
                )}
              </>
            }
            byline={
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px] text-muted">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-paper">
                  {initials(article.author.name)}
                </span>
                <span className="font-medium text-ink-soft">
                  {dict.article.by} {article.author.name}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {dict.article.published}{" "}
                  {article.publishedAt ? formatDate(article.publishedAt, locale) : ""}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <ClockIcon className="h-3.5 w-3.5" />
                  {readingMinutes} {dict.ui.minRead}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {formatNumber(article.views + 1, locale)} {dict.article.views}
                </span>
              </div>
            }
            shareRow={
              <div className="mt-6 flex flex-col gap-3 border-y border-line py-3 sm:flex-row sm:items-center sm:justify-between">
                <ShareRow
                  url={shareUrl}
                  title={translation.title}
                  label={dict.article.share}
                  copyLabel={locale === "ne" ? "लिंक कपी" : locale === "de" ? "Link kopieren" : "Copy link"}
                  copiedLabel={locale === "ne" ? "कपी भयो" : locale === "de" ? "Kopiert" : "Copied"}
                />
                <div className="flex items-center gap-2">
                  <BookmarkButton
                    articleId={article.id}
                    initialSaved={saved}
                    locale={locale}
                    saveLabel={dict.article.save}
                    savedLabel={dict.article.saved}
                    nextPath={path}
                  />
                </div>
              </div>
            }
            fallbackNotice={
              translation.usedFallback ? (
                <p className="mt-5 rounded-lg border border-accent/25 bg-accent/5 px-4 py-3 text-[12.5px] leading-relaxed text-accent">
                  {dict.article.translationNotice}
                </p>
              ) : null
            }
            cover={
              article.coverImage ? (
                <figure className="mt-7">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={article.coverImage}
                    alt={translation.title}
                    fetchPriority="high"
                    decoding="async"
                    className="w-full rounded-lg object-cover"
                  />
                  {article.coverCredit && (
                    <figcaption className="mt-1.5 text-right text-[10px] uppercase tracking-wider text-muted">
                      {article.coverCredit}
                    </figcaption>
                  )}
                </figure>
              ) : null
            }
            labels={{
              listen: dict.article.listen,
              stop: dict.article.stop,
              pause: dict.article.pause,
              resume: dict.article.resume,
              speed: dict.article.speed,
              slow: dict.article.slow,
              natural: dict.article.natural,
              normal: dict.article.normal,
              voiceUnavailable: dict.article.voiceUnavailable,
              autoTranslate: dict.article.autoTranslate,
              translating: dict.article.translating,
              machineTranslation: dict.article.machineTranslation,
              translationFailed: dict.article.translationFailed,
              viewIn: dict.article.viewIn,
              bilingual: dict.article.bilingual,
              bilingualHint: dict.article.bilingualHint,
            }}
          />
        </div>

        {tags.length > 0 && (
          <div className="mt-9 flex flex-wrap items-center gap-2 border-t border-line pt-5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              {dict.article.tags}
            </span>
            {tags.map((tag) => (
              <Link
                key={tag.slug}
                href={`/${locale}/search?q=${encodeURIComponent(tag.name)}`}
                className="rounded-full border border-line bg-surface px-2.5 py-1 text-[11.5px] text-ink-soft transition hover:border-accent hover:text-accent"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}

        {otherEditions.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
            <span className="uppercase tracking-[0.14em]">
              {locale === "ne" ? "अन्य भाषामा" : locale === "de" ? "Auch auf" : "Also in"}
            </span>
            {otherEditions.map((option) => (
              <Link
                key={option}
                href={`/${option}/news/${article.slug}`}
                hrefLang={option}
                className="rounded-full border border-line bg-surface px-2.5 py-1 text-ink-soft transition hover:border-accent hover:text-accent"
              >
                {localeNames[option]}
              </Link>
            ))}
            {availableLocales.length < locales.length && (
              <span className="text-muted/70">{dict.ui.unavailable}</span>
            )}
          </div>
        )}

        <div className="mt-9 flex items-start gap-3 rounded-xl bg-paper-deep/70 p-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-paper">
            {initials(article.author.name)}
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              {dict.article.by}
            </p>
            <p className="text-sm font-semibold text-ink">{article.author.name}</p>
            {article.author.bio && (
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{article.author.bio}</p>
            )}
          </div>
        </div>

        <CommentSection
          articleId={article.id}
          locale={locale}
          dict={dict}
          comments={comments}
          viewer={user}
          loginHref={`/${locale}/login?next=${encodeURIComponent(path)}`}
        />
      </article>

      {related.length > 0 && (
        <section className="mt-14 border-t border-line bg-paper-deep/40 py-10">
          <div className="wrap max-w-5xl">
            <SectionHeading label={dict.article.related} />
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <ArticleCard key={item.id} article={item} locale={locale} dict={dict} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
