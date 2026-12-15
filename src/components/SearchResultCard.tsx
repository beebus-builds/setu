import Link from "next/link";
import type { SearchHit } from "@/lib/articles";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/i18n";
import { articlePath, formatDate } from "@/lib/format";
import { highlightSegments, type Segment } from "@/lib/discovery";
import CoverImage from "@/components/CoverImage";
import { ClockIcon } from "@/components/icons";

function Highlighted({ segments }: { segments: Segment[] }) {
  return (
    <>
      {segments.map((segment, index) =>
        segment.highlight ? (
          <mark
            key={index}
            className="rounded-sm bg-accent/15 px-0.5 font-semibold text-inherit"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        ),
      )}
    </>
  );
}

export default function SearchResultCard({
  hit,
  query,
  locale,
  dict,
}: {
  hit: SearchHit;
  query: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const href = articlePath(locale, hit.slug);
  const snippet = hit.snippet || hit.summary;

  return (
    <article className="group grid gap-4 border-b border-line py-5 last:border-b-0 sm:grid-cols-[1fr_11rem]">
      <div className="min-w-0">
        {hit.topic && (
          <Link
            href={`/${locale}/section/${hit.topic.slug}`}
            className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent transition hover:text-accent-dark"
          >
            {hit.topic.name}
          </Link>
        )}
        <h3 className="mt-1.5 font-serif text-[1.35rem] font-medium leading-[1.25] text-ink">
          <Link href={href} className="title-link transition-colors hover:text-accent">
            <Highlighted segments={highlightSegments(hit.title, query)} />
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted">
          <Highlighted segments={highlightSegments(snippet, query)} />
        </p>

        {hit.matchedTerms.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
            {hit.matchedTerms.map((term) => (
              <Link
                key={term}
                href={`/${locale}/search?q=${encodeURIComponent(term)}`}
                className="text-[11.5px] text-muted underline decoration-line underline-offset-2 transition hover:text-accent hover:decoration-accent"
              >
                {term}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[11px] uppercase tracking-[0.09em] text-muted">
          <span>{formatDate(hit.publishedAt, locale, "short")}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="h-3.5 w-3.5" />
            {hit.readingMinutes} {dict.ui.minRead}
          </span>
        </div>
      </div>

      <Link href={href} className="order-first block sm:order-last" tabIndex={-1} aria-hidden="true">
        <CoverImage article={hit} locale={locale} ratio="aspect-[16/11] sm:aspect-[4/3]" />
      </Link>
    </article>
  );
}
