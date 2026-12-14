import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { isPushConfigured, vapidPublicKey } from "@/lib/push";
import PushSubscribeButton from "@/components/PushSubscribeButton";

type PageProps = { params: Promise<{ locale: string }> };

export default async function AdminOverviewPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const user = await getCurrentUser();

  const [published, drafts, pending, readers, editors, views, recent, queue] = await Promise.all([
    db.article.count({ where: { status: "PUBLISHED" } }),
    db.article.count({ where: { status: "DRAFT" } }),
    db.comment.count({ where: { status: "PENDING" } }),
    db.user.count({ where: { role: "READER" } }),
    db.user.count({ where: { role: { in: ["EDITOR", "ADMIN"] } } }),
    db.article.aggregate({ _sum: { views: true } }),
    db.article.findMany({
      orderBy: { updatedAt: "desc" },
      take: 6,
      include: {
        translations: { where: { locale: "en" } },
        author: { select: { name: true } },
      },
    }),
    db.comment.findMany({
      where: { status: "PENDING" },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        user: { select: { name: true } },
        article: { select: { slug: true, translations: { where: { locale: "en" } } } },
      },
    }),
  ]);

  const cards = [
    { label: "Published", value: published, href: `/${locale}/admin/articles?status=PUBLISHED` },
    { label: "Drafts", value: drafts, href: `/${locale}/admin/articles?status=DRAFT` },
    { label: "Comments to review", value: pending, href: `/${locale}/admin/comments` },
    { label: "Total views", value: views._sum.views ?? 0 },
    { label: "Readers", value: readers },
    { label: "Desk", value: editors },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink">
            {user?.name.split(" ")[0]}’s desk
          </h2>
          <p className="mt-1 text-[12.5px] text-muted">
            Write in English, add Nepali and German editions, then publish to all three.
          </p>
        </div>
        <Link
          href={`/${locale}/admin/articles/new`}
          className="rounded-full bg-accent px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-accent-dark"
        >
          + New article
        </Link>
      </div>

      <section className="rounded-xl border border-line bg-surface p-4">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Approval notifications (this device)
        </h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
          Enable push on the phone with Setu installed as a PWA. When the daily
          21:45 run prepares that day’s draft articles, you’ll get a notification
          with Approve &amp; publish and Review actions.
        </p>
        <div className="mt-3">
          {isPushConfigured() && vapidPublicKey() ? (
            <PushSubscribeButton
              publicKey={vapidPublicKey() as string}
              labels={{
                enable: "Enable notifications on this device",
                enabled: "Notifications on — this device will receive approval prompts.",
                denied: "Notifications are blocked for this site; allow them in browser settings.",
                failed: "Could not enable notifications — try again on the installed PWA.",
                unsupported:
                  "Push notifications aren’t supported in this browser. On iPhone, add Setu to the Home Screen first (iOS 16.4+).",
              }}
            />
          ) : (
            <p className="text-[12px] leading-relaxed text-muted">
              Push is not configured on the server yet (missing VAPID keys in
              environment variables).
            </p>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((card) => {
          const content = (
            <div className="rounded-xl border border-line bg-surface p-4 transition hover:border-accent/50">
              <p className="text-[20px] font-serif font-semibold text-ink">{card.value}</p>
              <p className="mt-0.5 text-[10.5px] uppercase tracking-[0.12em] text-muted">{card.label}</p>
            </div>
          );
          return card.href ? (
            <Link key={card.label} href={card.href}>
              {content}
            </Link>
          ) : (
            <div key={card.label}>{content}</div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
              Recently edited
            </h3>
            <Link href={`/${locale}/admin/articles`} className="text-[11.5px] text-accent">
              All articles →
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {recent.map((article) => (
              <li key={article.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <Link
                    href={`/${locale}/admin/articles/${article.id}`}
                    className="line-clamp-1 text-[13.5px] font-medium text-ink hover:text-accent"
                  >
                    {article.translations[0]?.title ?? "(untitled)"}
                  </Link>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {article.author.name} · {formatDateTime(article.updatedAt, "en")}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-sm px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                    article.status === "PUBLISHED"
                      ? "bg-jade/10 text-jade"
                      : article.status === "DRAFT"
                        ? "bg-paper-deep text-muted"
                        : "bg-accent/10 text-accent"
                  }`}
                >
                  {article.status}
                </span>
              </li>
            ))}
            {recent.length === 0 && (
              <li className="px-4 py-8 text-center text-xs text-muted">No articles yet.</li>
            )}
          </ul>
        </section>

        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
              Moderation queue
            </h3>
            <Link href={`/${locale}/admin/comments`} className="text-[11.5px] text-accent">
              Review →
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {queue.map((comment) => (
              <li key={comment.id} className="px-4 py-3">
                <p className="line-clamp-2 text-[12.5px] leading-relaxed text-ink-soft">{comment.body}</p>
                <p className="mt-1 text-[10.5px] text-muted">
                  {comment.user.name} on{" "}
                  <span className="text-ink-soft">
                    {comment.article.translations[0]?.title ?? comment.article.slug}
                  </span>
                </p>
              </li>
            ))}
            {queue.length === 0 && (
              <li className="px-4 py-8 text-center text-xs text-muted">Queue is clear.</li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
