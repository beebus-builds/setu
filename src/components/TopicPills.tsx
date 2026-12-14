import Link from "next/link";
import type { TopicView } from "@/lib/articles";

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
    `shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition ${
      active
        ? "border-ink bg-ink text-paper"
        : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent"
    }`;

  return (
    <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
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
          <span className="ml-1.5 text-[10px] opacity-60">{topic.articleCount}</span>
        </Link>
      ))}
    </div>
  );
}
