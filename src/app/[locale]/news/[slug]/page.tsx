import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { after } from "next/server";
import { getDictionary } from "@/i18n/dictionaries";
import { htmlLang, isLocale, localeNames, locales } from "@/lib/i18n";
import {
  getArticleDetail,
  getTagSlugsForArticle,
  incrementViews,
  isArticleSaved,
  topicName,
} from "@/lib/articles";
import { absolutize, breadcrumbGraph, jsonLdString, organizationId } from "@/lib/seo";
import { getCurrentUser } from "@/lib/auth";
import { absoluteUrl, formatDate, formatNumber } from "@/lib/format";
import { renderMarkdown, splitSources, toPlainText } from "@/lib/markdown";
import { sections, sectionPath } from "@/lib/sections";
import ArticleCard from "@/components/ArticleCard";
import ArticleTools from "@/components/ArticleTools";
import BookmarkButton from "@/components/BookmarkButton";
import CommentSection from "@/components/CommentSection";
import ReadingProgress from "@/components/ReadingProgress";
import Reveal from "@/components/Reveal";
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
  const { body: bodyMarkdown, sources } = splitSources(translation.body);
  const bodyHtml = renderMarkdown(bodyMarkdown);

  const topicSection = article.topic
    ? sections.find((entry) => entry.topic === article.topic?.slug)
    : undefined;
  const topicHref = article.topic
    ? topicSection
      ? sectionPath(locale, topicSection.slug)
      : `/${locale}/topics/${article.topic.slug}`
    : `/${locale}/news`;

  const otherTranslation =
    locale === "en"
      ? (article.translations.find((t) => t.locale === "ne") ??
        article.translations.find((t) => t.locale === "de"))
      : article.translations.find((t) => t.locale === "en");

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
      ? [{ name: section ?? article.topic.slug, path: topicHref }]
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

      <ReadingProgress />
      <article data-reading-progress className="wrap max-w-3xl pt-6 lg:pt-8">
        <nav className="font-sans text-[10.5px] uppercase tracking-[0.1em] text-muted">
          <Link href={`/${locale}/news`} className="hover:text-accent">
            {dict.nav.news}
          </Link>
          {article.topic && (
            <>
              {" / "}
              <Link href={topicHref} className="hover:text-accent">
                {locale === "ne"
                  ? article.topic.nameNe
                  : locale === "de"
                    ? article.topic.nameDe
                    : article.topic.nameEn}
              </Link>
            </>
          )}
        </nav>

        <header className="mt-4">
          <div className="flex flex-wrap items-center gap-2">
            {article.demo && (
              <span className="border border-line px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">
                {dict.article.demo}
              </span>
            )}
            {article.topic && (
              <Link
                href={topicHref}
                className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent hover:text-accent-dark"
              >
                {locale === "ne"
                  ? article.topic.nameNe
                  : locale === "de"
                    ? article.topic.nameDe
                    : article.topic.nameEn}
              </Link>
            )}
          </div>

          <h1 className="mt-3 text-balance font-serif text-[2.35rem] font-medium leading-[1.03] tracking-[-0.02em] text-ink sm:text-[3rem]">
            {translation.title}
          </h1>
          <p className="speakable-summary mt-4 font-serif text-[1.2rem] leading-[1.5] text-ink-soft">{translation.summary}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-y border-line py-2.5 text-[11.5px] text-muted">
            <span className="font-medium text-ink-soft">
              {dict.article.by} {article.author.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {dict.article.published}{" "}
              {article.publishedAt ? formatDate(article.publishedAt, locale) : ""}
            </span>
            {article.publishedAt && article.updatedAt.getTime() - article.publishedAt.getTime() > 60_000 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {dict.article.updated} {formatDate(article.updatedAt, locale)}
                </span>
              </>
            )}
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
        </header>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

        {translation.usedFallback && (
          <p className="mt-5 border-l-2 border-accent pl-3 text-[12.5px] leading-relaxed text-accent">
            {dict.article.translationNotice}
          </p>
        )}

        {article.coverImage && (
          <figure className="mt-7">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={article.coverImage}
              alt={translation.title}
              fetchPriority="high"
              decoding="async"
              className="w-full object-cover"
            />
            {article.coverCredit && (
              <figcaption className="mt-1.5 border-b border-line pb-1.5 text-[10px] uppercase tracking-[0.1em] text-muted">
                {article.coverCredit}
              </figcaption>
            )}
          </figure>
        )}

        <ArticleTools
          primaryHtml={bodyHtml}
          primaryLang={translation.locale}
          primaryLabel={localeNames[translation.locale]}
          other={
            otherTranslation && otherTranslation.locale !== translation.locale
              ? {
                  html: renderMarkdown(otherTranslation.body),
                  lang: isLocale(otherTranslation.locale) ? otherTranslation.locale : "en",
                  label: isLocale(otherTranslation.locale)
                    ? localeNames[otherTranslation.locale]
                    : "English",
                }
              : null
          }
          plainText={toPlainText(translation.body, 12_000)}
          labels={{
            listen: dict.article.listen,
            stop: dict.article.stop,
            bilingual: dict.article.bilingual,
            bilingualHint: dict.article.bilingualHint,
          }}
        />

        {sources && (
          <section className="mt-9 border-t border-ink pt-3" aria-label={dict.article.sources}>
            <h2 className="font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
              {dict.article.sources}
            </h2>
            <div
              className="article-body article-sources mt-2 text-[12.5px] leading-relaxed text-muted"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(sources) }}
            />
          </section>
        )}

        {tags.length > 0 && (
          <div className="mt-9 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line pt-4">
            <span className="font-sans text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
              {dict.article.tags}
            </span>
            {tags.map((tag) => (
              <Link
                key={tag.slug}
                href={`/${locale}/search?q=${encodeURIComponent(tag.name)}`}
                className="text-[12px] text-ink-soft underline decoration-line underline-offset-2 transition hover:text-accent hover:decoration-accent"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}

        {otherEditions.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
            <span className="font-sans uppercase tracking-[0.12em]">
              {locale === "ne" ? "अन्य भाषामा" : locale === "de" ? "Auch auf" : "Also in"}
            </span>
            {otherEditions.map((option) => (
              <Link
                key={option}
                href={`/${option}/news/${article.slug}`}
                hrefLang={option}
                className="text-ink-soft underline decoration-line underline-offset-2 transition hover:text-accent hover:decoration-accent"
              >
                {localeNames[option]}
              </Link>
            ))}
            {availableLocales.length < locales.length && (
              <span className="text-muted/70">{dict.ui.unavailable}</span>
            )}
          </div>
        )}

        <div className="mt-9 border-y border-line py-4">
          <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.15em] text-muted">
            {dict.article.by}
          </p>
          <p className="mt-1 font-serif text-[1.05rem] text-ink">{article.author.name}</p>
          {article.author.bio && (
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{article.author.bio}</p>
          )}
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
        <section className="mt-12 border-t border-ink py-8">
          <div className="wrap max-w-5xl">
            <SectionHeading label={dict.article.related} href={`/${locale}/news`} linkLabel={dict.ui.allNews} />
            <div className="grid gap-6 sm:grid-cols-3 sm:gap-0">
              {related.map((item, index) => (
                <Reveal
                  key={item.id}
                  delay={index * 70}
                  className={index > 0 ? "sm:col-rule sm:pl-6" : "sm:pr-6"}
                >
                  <ArticleCard article={item} locale={locale} dict={dict} variant="compact" rank={index + 1} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
