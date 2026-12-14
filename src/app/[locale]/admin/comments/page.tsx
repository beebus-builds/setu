import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { moderateCommentAction } from "@/actions/comments";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string }>;
};

const statuses = ["PENDING", "APPROVED", "REJECTED"] as const;

export default async function AdminCommentsPage({ params, searchParams }: PageProps) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const status = statuses.includes(query.status as (typeof statuses)[number])
    ? (query.status as (typeof statuses)[number])
    : "PENDING";

  const [comments, grouped] = await Promise.all([
    db.comment.findMany({
      where: { status },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { name: true, email: true, role: true } },
        article: {
          select: {
            slug: true,
            translations: { where: { locale: "en" }, select: { title: true } },
          },
        },
      },
    }),
    db.comment.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const counts = Object.fromEntries(grouped.map((row) => [row.status, row._count._all]));

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-serif text-2xl font-semibold text-ink">Comments</h2>
        <p className="mt-0.5 text-[12px] text-muted">
          Reader comments appear on the article only after a person on the desk approves them.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {statuses.map((option) => {
          const active = option === status;
          return (
            <Link
              key={option}
              href={`/${locale}/admin/comments?status=${option}`}
              className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium transition ${
                active ? "bg-ink text-paper" : "border border-line bg-surface text-ink-soft hover:border-accent"
              }`}
            >
              {option.charAt(0) + option.slice(1).toLowerCase()} ({counts[option] ?? 0})
            </Link>
          );
        })}
      </div>

      <div className="space-y-3">
        {comments.map((comment) => (
          <article key={comment.id} className="rounded-xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
              <p>
                <span className="font-semibold text-ink">{comment.user.name}</span>{" "}
                <span>({comment.user.email})</span>
                {comment.user.role !== "READER" && (
                  <span className="ml-1.5 rounded-sm bg-accent/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-accent">
                    {comment.user.role}
                  </span>
                )}
              </p>
              <time dateTime={comment.createdAt.toISOString()}>
                {formatDateTime(comment.createdAt, "en")}
              </time>
            </div>

            <p className="mt-2 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-soft">
              {comment.body}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <Link
                href={`/${locale}/news/${comment.article.slug}`}
                className="line-clamp-1 text-[11.5px] text-accent hover:underline"
              >
                on: {comment.article.translations[0]?.title ?? comment.article.slug}
              </Link>

              <div className="flex items-center gap-1.5">
                {[
                  { decision: "APPROVED", label: "Approve" },
                  { decision: "REJECTED", label: "Reject" },
                  { decision: "PENDING", label: "Back to queue" },
                ].map((option) => (
                  <form key={option.decision} action={moderateCommentAction}>
                    <input type="hidden" name="commentId" value={comment.id} />
                    <input type="hidden" name="decision" value={option.decision} />
                    <button
                      type="submit"
                      className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                        option.decision === "APPROVED"
                          ? "border-jade/30 bg-jade/5 text-jade hover:bg-jade/10"
                          : option.decision === "REJECTED"
                            ? "border-accent/30 bg-accent/5 text-accent hover:bg-accent/10"
                            : "border-line text-muted hover:border-ink hover:text-ink"
                      }`}
                    >
                      {option.label}
                    </button>
                  </form>
                ))}
              </div>
            </div>
          </article>
        ))}

        {comments.length === 0 && (
          <p className="rounded-xl border border-dashed border-line bg-surface/60 px-5 py-12 text-center text-xs text-muted">
            Nothing in this queue.
          </p>
        )}
      </div>
    </div>
  );
}
