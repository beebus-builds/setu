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

  const resultTopics = [...new Map(allResults.flatMap((hit) => (hit.topic ? [[hit.topic.slug, hit.topic.name] as const] : []))).entries()];
  const results = activeTopic ? allResults.filter((hit) => hit.topic?.slug === activeTopic) : allResults;

  const popularLabel =
    locale === "ne" ? "अहिले लोकप्रिय" : locale === "de" ? "Gerade beliebt" : "Popular right now";
  const didYouMeanLabel =
    locale === "ne" ? "के तपाईंले खोज्नुभयो?" : locale === "de" ? "Meinten Sie?" : "Did you mean?";

  return (
    <div className="wrap max-w-3xl py-10 lg:py-12">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
          {dict.nav.search}
        </p>
        <h1 className="mt-2 font-serif text-4xl font-semibold text-ink">{dict.search.title}</h1>
      </header>

      <div className="mt-6">
        <SearchForm locale={locale} dict={dict} defaultValue={q} />
      </div>

      <div className="mt-8">
        {q ? (
          results.length > 0 ? (
            <>
              <p className="mb-2 text-xs text-muted" role="status">
                {results.length} · {dict.ui.resultsFor} “{q}”
              </p>

              {resultTopics.length > 1 && (
                <div className="mb-4 flex flex-wrap gap-1.5" aria-label={dict.nav.topics}>
                  <Link
                    href={`/${locale}/search?q=${encodeURIComponent(q)}`}
                    aria-current={!activeTopic ? "true" : undefined}
                    className={`inline-flex min-h-9 items-center rounded-full border px-3.5 text-[11.5px] font-medium transition active:scale-[.98] ${
                      !activeTopic
                        ? "border-ink bg-ink text-paper"
                        : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent"
                    }`}
                  >
                    {dict.ui.allNews}
                  </Link>
                  {resultTopics.map(([slug, name]) => (
                    <Link
                      key={slug}
                      href={`/${locale}/search?q=${encodeURIComponent(q)}&topic=${encodeURIComponent(slug)}`}
                      aria-current={activeTopic === slug ? "true" : undefined}
                      className={`inline-flex min-h-9 items-center rounded-full border px-3.5 text-[11.5px] font-medium transition active:scale-[.98] ${
                        activeTopic === slug
                          ? "border-ink bg-ink text-paper"
                          : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent"
                      }`}
                    >
                      {name}
                    </Link>
                  ))}
                </div>
              )}

              {results.map((hit, index) => (
                <Reveal key={hit.id} delay={Math.min(index, 6) * 50}>
                  <SearchResultCard hit={hit} query={q} locale={locale} dict={dict} />
                </Reveal>
              ))}
            </>
          ) : (
            <>
              <EmptyState title={dict.ui.noResults} locale={locale} />
              {suggestions.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm text-muted">
                  <span>{didYouMeanLabel}</span>
                  {suggestions.map((suggestion) => (
                    <Link
                      key={suggestion}
                      href={`/${locale}/search?q=${encodeURIComponent(suggestion)}`}
                      className="inline-flex min-h-9 items-center rounded-full border border-accent/30 bg-accent/5 px-3.5 font-semibold text-accent transition hover:bg-accent hover:text-white active:scale-[.98]"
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
            <p className="rounded-xl border border-dashed border-line bg-surface/60 px-5 py-10 text-center text-sm text-muted">
              {dict.search.empty}
            </p>
            {topics.length > 0 && (
              <div className="mt-8">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                  {dict.ui.browseTopics}
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {topics.map((topic) => (
                    <Link
                      key={topic.slug}
                      href={`/${locale}/topics/${topic.slug}`}
                      className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 text-[12.5px] font-medium text-ink-soft transition hover:border-accent hover:text-accent active:scale-[.98]"
                    >
                      {topic.name}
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
    <div className="mt-8">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">{label}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <Link
            key={tag}
            href={`/${locale}/search?q=${encodeURIComponent(tag)}`}
            className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-4 text-[12.5px] font-medium text-ink-soft transition hover:border-accent hover:text-accent active:scale-[.98]"
          >
            #{tag}
          </Link>
        ))}
      </div>
    </div>
  );
}
