import Link from "next/link";
import type { ArticleCardData } from "@/lib/articles";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/i18n";
import { articlePath, formatDate } from "@/lib/format";
import CoverImage from "@/components/CoverImage";
import { ClockIcon } from "@/components/icons";

function Meta({
  article,
  locale,
  dict,
  className = "",
}: {
  article: ArticleCardData;
  locale: Locale;
  dict: Dictionary;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-muted ${className}`}>
      <span>{formatDate(article.publishedAt, locale, "short")}</span>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1">
        <ClockIcon className="h-3.5 w-3.5" />
        {article.readingMinutes} {dict.ui.minRead}
      </span>
      {article.usedFallback && (
        <>
          <span aria-hidden="true">·</span>
          <span className="text-accent/80">{dict.ui.unavailable}</span>
        </>
      )}
    </div>
  );
}

function Kicker({
  article,
  locale,
  tone = "accent",
}: {
  article: ArticleCardData;
  locale: Locale;
  tone?: "accent" | "quiet";
}) {
  if (!article.topic) return null;
  return (
    <span
      className={`font-sans text-[10.5px] font-extrabold uppercase tracking-[0.2em] ${
        tone === "accent" ? "text-accent" : "text-muted"
      }`}
    >
      {article.topic.name}
    </span>
  );
}

export default function ArticleCard({
  article,
  locale,
  dict,
  variant = "standard",
  rank,
}: {
  article: ArticleCardData;
  locale: Locale;
  dict: Dictionary;
  variant?: "hero" | "standard" | "compact" | "list";
  rank?: number;
}) {
  const href = articlePath(locale, article.slug);

  if (variant === "compact") {
    return (
      <article className="group flex gap-4 border-b border-line py-4 last:border-b-0">
        {typeof rank === "number" && (
          <span className="mt-0.5 font-serif text-[1.9rem] leading-none font-black text-ink/15 transition-colors duration-300 group-hover:text-accent/40">
            {String(rank).padStart(2, "0")}
          </span>
        )}
        <div className="min-w-0">
          <Kicker article={article} locale={locale} tone="quiet" />
          <h3 className="mt-1 font-serif text-[1.05rem] font-semibold leading-snug text-ink">
            <Link href={href} className="title-link transition hover:text-accent">
              {article.title}
            </Link>
          </h3>
          <Meta article={article} locale={locale} dict={dict} className="mt-1.5" />
        </div>
      </article>
    );
  }

  if (variant === "list") {
    return (
      <article className="group grid gap-4 border-b border-line py-5 last:border-b-0 sm:grid-cols-[1fr_13rem]">
        <div className="min-w-0">
          <Kicker article={article} locale={locale} />
          <h3 className="mt-1.5 font-serif text-xl font-semibold leading-snug text-ink">
            <Link href={href} className="title-link transition hover:text-accent">
              {article.title}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">{article.summary}</p>
          <Meta article={article} locale={locale} dict={dict} className="mt-2.5" />
        </div>
        <Link href={href} className="order-first block sm:order-last" tabIndex={-1} aria-hidden="true">
          <CoverImage article={article} locale={locale} ratio="aspect-[16/11] sm:aspect-[4/3]" />
        </Link>
      </article>
    );
  }

  if (variant === "hero") {
    return (
      <article className="group grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-10">
        <Link href={href} className="block overflow-hidden" tabIndex={-1} aria-hidden="true">
          <CoverImage
            article={article}
            locale={locale}
            priority
            ratio="aspect-[16/10] lg:aspect-[4/3]"
            sizes="(min-width: 1024px) 55vw, 100vw"
          />
        </Link>
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="rounded-sm bg-accent px-2 py-0.5 font-sans text-[10px] font-extrabold uppercase tracking-[0.18em] text-white">
              {dict.ui.topStory}
            </span>
            <Kicker article={article} locale={locale} />
          </div>
          <h2 className="mt-3 text-balance font-serif text-[2.35rem] font-extrabold leading-[1.04] text-ink sm:text-[3.1rem]">
            <Link href={href} className="title-link transition hover:text-accent">
              {article.title}
            </Link>
          </h2>
          <p className="mt-4 line-clamp-3 font-serif text-[1.12rem] italic leading-relaxed text-ink-soft">{article.summary}</p>
          <div className="mt-4 flex items-center gap-3 text-[11.5px] text-muted">
            <span className="font-medium text-ink-soft">
              {dict.article.by} {article.author.name}
            </span>
            <span aria-hidden="true">·</span>
            <Meta article={article} locale={locale} dict={dict} />
          </div>
          <Link
            href={href}
            className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-accent transition hover:gap-2.5 hover:text-accent-dark"
          >
            {dict.ui.readMore} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article className="card-lift group flex h-full flex-col rounded-xl border border-line bg-surface p-3 shadow-[0_1px_2px_rgba(23,18,14,0.05)]">
      <Link href={href} className="block overflow-hidden rounded-lg" tabIndex={-1} aria-hidden="true">
        <CoverImage
          article={article}
          locale={locale}
          ratio="aspect-[16/10]"
          sizes="(min-width: 1024px) 30vw, 100vw"
        />
      </Link>
      <div className="flex flex-1 flex-col px-1 pt-3.5">
        <Kicker article={article} locale={locale} />
        <h3 className="mt-1.5 text-balance font-serif text-[1.3rem] font-bold leading-snug text-ink">
          <Link href={href} className="title-link transition hover:text-accent">
            {article.title}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 flex-1 text-[13.5px] leading-relaxed text-muted">
          {article.summary}
        </p>
        <Meta article={article} locale={locale} dict={dict} className="mt-3" />
      </div>
    </article>
  );
}
