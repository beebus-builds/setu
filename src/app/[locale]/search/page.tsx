import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/lib/i18n";
import { getPopularTags, getTopics, searchArticles, suggestSearchTerm } from "@/lib/articles";
import SearchForm from "@/components/SearchForm";
import SearchResultCard from "@/components/SearchResultCard";
import EmptyState from "@/components/EmptyState";
import Reveal from "@/components/Reveal";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; topic?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  return {
    title: getDictionary(raw).search.title,
    description: getDictionary(raw).seo.description,
    robots: { index: false, follow: true },
    alternates: { canonical: `/${raw}/search` },
  };
}

const filterClass = (active: boolean) =>
  `shrink-0 whitespace-nowrap border-b-2 pb-1 font-sans text-[11px] uppercase tracking-[0.1em] transition ${
    active
      ? "border-accent font-semibold text-accent"
      : "border-transparent text-muted hover:border-line-strong hover:text-ink"
  }`;

export default async function SearchPage({ params, searchParams }: PageProps) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  const q = (query.q ?? "").trim().slice(0, 100);
  const activeTopic = (query.topic ?? "").trim();
  const [allResults, popularTags, topics] = await Promise.all([
    q ? searchArticles(q, locale, 30) : Promise.resolve([]),
    getPopularTags(8),
    getTopics(locale),
  ]);
  const suggestions = q && allResults.length === 0 ? await suggestSearchTerm(q, locale) : [];

  const resultTopics = [
    ...new Map(
      allResults.flatMap((hit) => (hit.topic ? [[hit.topic.slug, hit.topic.name] as const] : [])),
    ).entries(),
  ];
  const results = activeTopic ? allResults.filter((hit) => hit.topic?.slug === activeTopic) : allResults;

  const popularLabel =
    locale === "ne" ? "अहिले लोकप्रिय" : locale === "de" ? "Gerade beliebt" : "Popular right now";
  const didYouMeanLabel =
    locale === "ne" ? "के तपाईंको मतलब" : locale === "de" ? "Meinten Sie?" : "Did you mean?";

  return (
    <div className="wrap max-w-3xl py-8 lg:py-10">
      <header className="border-b border-ink pb-4">
        <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent">
          {dict.nav.search}
        </p>
        <h1 className="mt-2 font-serif text-[2.4rem] font-medium leading-[1.02] tracking-[-0.02em] text-ink">
          {dict.search.title}
        </h1>
      </header>

      <div className="mt-5">
        <SearchForm locale={locale} dict={dict} defaultValue={q} />
      </div>

      <div className="mt-7">
        {q ? (
          results.length > 0 ? (
            <>
              <p className="mb-3 border-b border-line pb-2 font-sans text-[11px] uppercase tracking-[0.1em] text-muted" role="status">
                {results.length} · {dict.ui.resultsFor} “{q}”
              </p>

              {resultTopics.length > 1 && (
                <div className="no-scrollbar mb-4 flex gap-5 overflow-x-auto" aria-label={dict.nav.topics}>
                  <Link
                    href={`/${locale}/search?q=${encodeURIComponent(q)}`}
                    aria-current={!activeTopic ? "true" : undefined}
                    className={filterClass(!activeTopic)}
                  >
                    {dict.ui.allNews}
                  </Link>
                  {resultTopics.map(([slug, name]) => (
                    <Link
                      key={slug}
                      href={`/${locale}/search?q=${encodeURIComponent(q)}&topic=${encodeURIComponent(slug)}`}
                      aria-current={activeTopic === slug ? "true" : undefined}
                      className={filterClass(activeTopic === slug)}
                    >
                      {name}
                    </Link>
                  ))}
                </div>
              )}

              {results.map((hit, index) => (
                <Reveal key={hit.id} delay={Math.min(index, 6) * 40}>
                  <SearchResultCard hit={hit} query={q} locale={locale} dict={dict} />
                </Reveal>
              ))}
            </>
          ) : (
            <>
              <EmptyState title={dict.ui.noResults} locale={locale} />
              {suggestions.length > 0 && (
                <div className="mt-4 flex flex-wrap items-baseline gap-3 text-[13px] text-muted">
                  <span>{didYouMeanLabel}</span>
                  {suggestions.map((suggestion) => (
                    <Link
                      key={suggestion}
                      href={`/${locale}/search?q=${encodeURIComponent(suggestion)}`}
                      className="border-b border-accent pb-0.5 font-semibold text-accent transition hover:text-accent-dark"
                    >
                      {suggestion}
                    </Link>
                  ))}
                </div>
              )}
              {popularTags.length > 0 && (
                <TagChips tags={popularTags} locale={locale} label={popularLabel} />
              )}
            </>
          )
        ) : (
          <>
            <p className="max-w-[56ch] text-[13.5px] leading-relaxed text-muted">{dict.search.empty}</p>
            {topics.length > 0 && (
              <div className="mt-8 border-t border-ink pt-3">
                <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                  {dict.ui.browseTopics}
                </h2>
                <div className="mt-2 grid gap-x-8 sm:grid-cols-2">
                  {topics.map((topic) => (
                    <Link
                      key={topic.slug}
                      href={`/${locale}/topics/${topic.slug}`}
                      className="flex items-baseline justify-between gap-4 border-b border-line py-2 text-[13.5px] text-ink-soft transition hover:text-accent"
                    >
                      <span>{topic.name}</span>
                      <span className="font-sans text-[10.5px] tabular-nums text-muted">
                        {topic.articleCount}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {popularTags.length > 0 && (
              <TagChips tags={popularTags} locale={locale} label={popularLabel} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function TagChips({ tags, locale, label }: { tags: string[]; locale: string; label: string }) {
  return (
    <div className="mt-8 border-t border-line pt-3">
      <h2 className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{label}</h2>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
        {tags.map((tag) => (
          <Link
            key={tag}
            href={`/${locale}/search?q=${encodeURIComponent(tag)}`}
            className="text-[13px] text-ink-soft underline decoration-line underline-offset-2 transition hover:text-accent hover:decoration-accent"
          >
            #{tag}
          </Link>
        ))}
      </div>
    </div>
  );
}
