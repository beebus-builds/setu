import Link from "next/link";
import type { TopicView } from "@/lib/articles";

/**
 * Topic filter as a newspaper index line rather than a row of pills: the
 * active topic is marked with a burgundy rule, everything else is quiet.
 */
export default function TopicPills({
  topics,
  locale,
  activeSlug,
  allLabel,
  basePath = `/${locale}/news`,
}: {
  topics: TopicView[];
  locale: string;
  activeSlug?: string;
  allLabel: string;
  basePath?: string;
}) {
  const itemClass = (active: boolean) =>
    `shrink-0 whitespace-nowrap border-b-2 pb-1 font-sans text-[11px] uppercase tracking-[0.1em] transition ${
      active
        ? "border-accent font-semibold text-accent"
        : "border-transparent text-muted hover:border-line-strong hover:text-ink"
    }`;

  return (
    <div className="no-scrollbar -mx-5 flex gap-5 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
      <Link href={basePath} className={itemClass(!activeSlug)}>
        {allLabel}
      </Link>
      {topics.map((topic) => (
        <Link
          key={topic.slug}
          href={`${basePath}?topic=${topic.slug}`}
          className={itemClass(activeSlug === topic.slug)}
        >
          {topic.name}
          <span className="ml-1.5 tabular-nums opacity-60">{topic.articleCount}</span>
        </Link>
      ))}
    </div>
  );
}
