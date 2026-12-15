import Link from "next/link";
import type { ArticleCardData } from "@/lib/articles";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/i18n";
import { articlePath, formatDate } from "@/lib/format";
import CoverImage from "@/components/CoverImage";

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
    <div
      className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] uppercase tracking-[0.09em] text-muted ${className}`}
    >
      <span>{formatDate(article.publishedAt, locale, "short")}</span>
      <span aria-hidden="true">·</span>
      <span>
        {article.readingMinutes} {dict.ui.minRead}
      </span>
      {article.usedFallback && (
        <>
          <span aria-hidden="true">·</span>
          <span className="normal-case tracking-normal text-accent/80">{dict.ui.unavailable}</span>
        </>
      )}
    </div>
  );
}

function Kicker({
  article,
  tone = "accent",
}: {
  article: ArticleCardData;
  tone?: "accent" | "quiet";
}) {
  if (!article.topic) return null;
  return (
    <span
      className={`font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] ${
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
  headingLevel = "h2",
}: {
  article: ArticleCardData;
  locale: Locale;
  dict: Dictionary;
  variant?: "hero" | "standard" | "compact" | "list";
  rank?: number;
  /** The lead story on a front page is the page's main heading (h1). */
  headingLevel?: "h1" | "h2";
}) {
  const href = articlePath(locale, article.slug);

  if (variant === "compact") {
    return (
      <article className="group grid grid-cols-[2.1rem_1fr] gap-3 border-b border-line py-3.5 last:border-b-0">
        {typeof rank === "number" && (
          <span className="pt-0.5 font-serif text-[1.5rem] leading-none font-medium tabular-nums text-line-strong transition-colors group-hover:text-accent">
            {String(rank).padStart(2, "0")}
          </span>
        )}
        <div className="min-w-0">
          <Kicker article={article} tone="quiet" />
          <h3 className="mt-0.5 font-serif text-[1.06rem] font-medium leading-[1.28] text-ink">
            <Link href={href} className="title-link transition-colors hover:text-accent">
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
      <article className="group grid gap-4 border-b border-line py-6 first:pt-0 sm:grid-cols-[1fr_11.5rem] sm:gap-6">
        <div className="min-w-0">
          <Kicker article={article} />
          <h3 className="mt-1.5 font-serif text-[1.45rem] font-medium leading-[1.22] text-ink">
            <Link href={href} className="title-link transition-colors hover:text-accent">
              {article.title}
            </Link>
          </h3>
          <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-muted">{article.summary}</p>
          <Meta article={article} locale={locale} dict={dict} className="mt-2.5" />
        </div>
        <Link href={href} className="order-first block sm:order-last" tabIndex={-1} aria-hidden="true">
          <CoverImage article={article} locale={locale} ratio="aspect-[16/10] sm:aspect-[4/3]" />
        </Link>
      </article>
    );
  }

  if (variant === "hero") {
    const Heading = headingLevel;
    return (
      <article className="group">
        <div className="flex items-center gap-2.5">
          <Kicker article={article} />
          <span className="h-3 w-px bg-line-strong" aria-hidden="true" />
          <span className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-muted">
            {dict.ui.topStory}
          </span>
        </div>
        <Heading className="mt-3 text-balance font-serif text-[2.3rem] font-medium leading-[1.03] tracking-[-0.02em] text-ink sm:text-[3.15rem] lg:text-[3.5rem]">
          <Link href={href} className="title-link transition-colors hover:text-accent">
            {article.title}
          </Link>
        </Heading>
        <p className="mt-4 max-w-[52ch] font-serif text-[1.2rem] leading-[1.5] text-ink-soft">
          {article.summary}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-[11.5px] text-muted">
          <span className="font-medium text-ink-soft">
            {dict.article.by} {article.author.name}
          </span>
          <span aria-hidden="true">·</span>
          <Meta article={article} locale={locale} dict={dict} />
        </div>
        <Link href={href} className="mt-5 block" tabIndex={-1} aria-hidden="true">
          <CoverImage
            article={article}
            locale={locale}
            priority
            ratio="aspect-[16/9]"
            sizes="(min-width: 1024px) 62vw, 100vw"
          />
        </Link>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col">
      <Link href={href} className="mb-3 block" tabIndex={-1} aria-hidden="true">
        <CoverImage
          article={article}
          locale={locale}
          ratio="aspect-[16/10]"
          sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
        />
      </Link>
      <div className="border-t border-ink/80 pt-2.5">
        <Kicker article={article} />
        <h3 className="mt-1.5 text-balance font-serif text-[1.32rem] font-medium leading-[1.24] text-ink">
          <Link href={href} className="title-link transition-colors hover:text-accent">
            {article.title}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted">{article.summary}</p>
        <Meta article={article} locale={locale} dict={dict} className="mt-3" />
      </div>
    </article>
  );
}
