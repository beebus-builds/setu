import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/lib/i18n";
import { searchArticles } from "@/lib/articles";
import ArticleCard from "@/components/ArticleCard";
import SearchForm from "@/components/SearchForm";
import EmptyState from "@/components/EmptyState";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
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
  const results = q ? await searchArticles(q, locale) : [];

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
              <p className="mb-2 text-xs text-muted">
                {results.length} · {dict.ui.resultsFor} “{q}”
              </p>
              {results.map((article) => (
                <ArticleCard key={article.id} article={article} locale={locale} dict={dict} variant="list" />
              ))}
            </>
          ) : (
            <EmptyState title={dict.ui.noResults} hint={dict.tagline} locale={locale} />
          )
        ) : (
          <p className="rounded-xl border border-dashed border-line bg-surface/60 px-5 py-10 text-center text-sm text-muted">
            {dict.search.empty}
          </p>
        )}
      </div>
    </div>
  );
}
