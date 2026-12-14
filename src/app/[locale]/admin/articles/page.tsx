import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { deleteArticleAction } from "@/actions/articles";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
};

const statuses = ["PUBLISHED", "DRAFT", "ARCHIVED"] as const;

export default async function AdminArticlesPage({ params, searchParams }: PageProps) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const status = statuses.includes(query.status as (typeof statuses)[number])
    ? (query.status as (typeof statuses)[number])
    : undefined;

  const [articles, grouped] = await Promise.all([
    db.article.findMany({
      where: status ? { status } : {},
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        translations: { where: { locale: "en" } },
        topic: true,
        author: { select: { name: true } },
        _count: { select: { comments: true } },
      },
    }),
    db.article.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts = Object.fromEntries(grouped.map((row) => [row.status, row._count._all]));
  const total = grouped.reduce((sum, row) => sum + row._count._all, 0);

  const tabs = [
    { key: undefined, label: `All (${total})` },
    { key: "PUBLISHED", label: `Published (${counts.PUBLISHED ?? 0})` },
    { key: "DRAFT", label: `Drafts (${counts.DRAFT ?? 0})` },
    { key: "ARCHIVED", label: `Archived (${counts.ARCHIVED ?? 0})` },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink">Articles</h2>
          <p className="mt-0.5 text-[12px] text-muted">
            {total} stories across three editions.
          </p>
        </div>
        <Link
          href={`/${locale}/admin/articles/new`}
          className="rounded-full bg-accent px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-accent-dark"
        >
          + New article
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((tab) => {
          const href = tab.key
            ? `/${locale}/admin/articles?status=${tab.key}`
            : `/${locale}/admin/articles`;
          const active = status === tab.key;
          return (
            <Link
              key={tab.label}
              href={href}
              className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium transition ${
                active ? "bg-ink text-paper" : "border border-line bg-surface text-ink-soft hover:border-accent"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="hidden grid-cols-[1fr_7rem_8rem_7rem_5rem_4rem] gap-3 border-b border-line px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted lg:grid">
          <span>Headline</span>
          <span>Topic</span>
          <span>Author</span>
          <span>Updated</span>
          <span>Views</span>
          <span className="text-right">Edit</span>
        </div>
        <ul className="divide-y divide-line">
          {articles.map((article) => (
            <li
              key={article.id}
              className="grid gap-2 px-4 py-3 lg:grid-cols-[1fr_7rem_8rem_7rem_5rem_4rem] lg:items-center lg:gap-3"
            >
              <div className="min-w-0">
                <Link
                  href={`/${locale}/admin/articles/${article.id}`}
                  className="line-clamp-1 text-[13.5px] font-medium text-ink hover:text-accent"
                >
                  {article.translations[0]?.title ?? "(untitled)"}
                </Link>
                <div className="mt-0.5 flex items-center gap-2 text-[10.5px] text-muted">
                  <span
                    className={`rounded-sm px-1.5 py-0.5 font-semibold uppercase tracking-wider ${
                      article.status === "PUBLISHED"
                        ? "bg-jade/10 text-jade"
                        : article.status === "DRAFT"
                          ? "bg-paper-deep text-muted"
                          : "bg-accent/10 text-accent"
                    }`}
                  >
                    {article.status}
                  </span>
                  {article.featured && <span className="text-accent">Featured</span>}
                  {article.demo && <span>Sample</span>}
                  <span>· {article._count.comments} comments</span>
                </div>
              </div>
              <span className="text-[11.5px] text-muted">{article.topic?.nameEn ?? "—"}</span>
              <span className="text-[11.5px] text-muted">{article.author.name}</span>
              <span className="text-[11px] text-muted">{formatDateTime(article.updatedAt, "en")}</span>
              <span className="text-[11px] text-muted">{article.views}</span>
              <div className="flex items-center justify-end gap-1">
                <Link
                  href={`/${locale}/admin/articles/${article.id}`}
                  className="rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-ink-soft hover:border-accent hover:text-accent"
                >
                  Edit
                </Link>
                <form action={deleteArticleAction}>
                  <input type="hidden" name="id" value={article.id} />
                  <input type="hidden" name="locale" value={locale} />
                  <ConfirmSubmitButton
                    message={`Delete “${article.translations[0]?.title ?? article.slug}”? This cannot be undone.`}
                    className="rounded-full p-1.5 text-muted transition hover:bg-accent/10 hover:text-accent"
                  />
                </form>
              </div>
            </li>
          ))}
          {articles.length === 0 && (
            <li className="px-4 py-12 text-center text-xs text-muted">No articles in this view.</li>
          )}
        </ul>
      </div>
    </div>
  );
}
