import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getSocialQueue } from "@/lib/social";
import {
  enqueueArticleSocialAction,
  processSocialQueueAction,
  publishSocialPostAction,
  skipSocialPostAction,
} from "@/actions/social";
import { formatDateTime } from "@/lib/format";

type PageProps = { params: Promise<{ locale: string }> };

const statusStyle: Record<string, string> = {
  PENDING: "bg-accent/10 text-accent",
  POSTED: "bg-jade/10 text-jade",
  FAILED: "bg-accent/15 text-accent-dark",
  SKIPPED: "bg-paper-deep text-muted",
};

export default async function AdminSocialPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const { queue, recent, pending, posted, failed, config } = await getSocialQueue();
  const tokenReady = Boolean(process.env.FACEBOOK_PAGE_ACCESS_TOKEN);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink">Social publishing</h2>
          <p className="mt-0.5 max-w-2xl text-[12px] text-muted">
            Published stories are queued for the Facebook Page and Instagram automatically. Without
            credentials the queue records SKIPPED with the exact reason — nothing is pretended.
          </p>
        </div>
        <form action={processSocialQueueAction}>
          <button
            type="submit"
            className="rounded-full bg-ink px-4 py-2 text-[12.5px] font-semibold text-paper transition hover:bg-accent"
          >
            ▶ Process queue ({pending})
          </button>
        </form>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div
          className={`rounded-xl border p-4 ${
            config.facebook.configured
              ? "border-jade/30 bg-jade/5"
              : "border-line bg-surface"
          }`}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">
            Facebook Page
          </p>
          <p className="mt-1 text-[12px] text-muted">
            {config.facebook.configured
              ? `Connected · page ${config.facebook.pageId}`
              : "Not connected"}
          </p>
          {!config.facebook.configured && (
            <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
              Set <code className="rounded bg-paper-deep px-1">FACEBOOK_PAGE_ID</code> and{" "}
              <code className="rounded bg-paper-deep px-1">FACEBOOK_PAGE_ACCESS_TOKEN</code>.
            </p>
          )}
        </div>
        <div
          className={`rounded-xl border p-4 ${
            config.instagram.configured ? "border-jade/30 bg-jade/5" : "border-line bg-surface"
          }`}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink">
            Instagram Business
          </p>
          <p className="mt-1 text-[12px] text-muted">
            {config.instagram.configured
              ? `Connected · account ${config.instagram.accountId}`
              : "Not connected"}
          </p>
          {!config.instagram.configured && (
            <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
              Set <code className="rounded bg-paper-deep px-1">INSTAGRAM_BUSINESS_ACCOUNT_ID</code>{" "}
              and the page token. Instagram needs a cover image on the story.
            </p>
          )}
        </div>
      </div>

      {!tokenReady && (
        <p className="rounded-xl border border-accent/25 bg-accent/5 px-4 py-3 text-[11.5px] leading-relaxed text-accent">
          No Meta access token is configured in this environment. Try a post below to see the exact
          skip reason the desk would record in production.
        </p>
      )}

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Pending", value: pending },
          { label: "Posted", value: posted },
          { label: "Failed", value: failed },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-line bg-surface p-4">
            <p className="font-serif text-2xl font-semibold text-ink">{card.value}</p>
            <p className="mt-0.5 text-[10.5px] uppercase tracking-[0.12em] text-muted">
              {card.label}
            </p>
          </div>
        ))}
      </div>

      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Queue · latest {queue.length}
        </h3>
        <div className="mt-3 space-y-2">
          {queue.map((post) => {
            const title = post.article?.translations[0]?.title ?? "(story removed)";
            return (
              <div key={post.id} className="rounded-xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                      <span className="rounded-full bg-paper-deep px-2 py-0.5">{post.platform}</span>
                      <span className={`rounded-full px-2 py-0.5 ${statusStyle[post.status] ?? ""}`}>
                        {post.status}
                      </span>
                      <span className="font-normal normal-case tracking-normal">
                        {formatDateTime(post.createdAt, locale)}
                      </span>
                    </p>
                    <p className="mt-1.5 line-clamp-1 text-[13px] font-medium text-ink">{title}</p>
                    <p className="mt-1 line-clamp-2 whitespace-pre-line text-[11px] leading-relaxed text-muted">
                      {post.message}
                    </p>
                    {post.error && (
                      <p className="mt-1.5 text-[10.5px] leading-relaxed text-accent">{post.error}</p>
                    )}
                    {post.remoteId && (
                      <p className="mt-1 text-[10px] text-muted">Remote id: {post.remoteId}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {post.status !== "POSTED" && (
                      <form action={publishSocialPostAction}>
                        <input type="hidden" name="id" value={post.id} />
                        <button
                          type="submit"
                          className="rounded-full bg-ink px-3 py-1 text-[10.5px] font-semibold text-paper transition hover:bg-accent"
                        >
                          {post.status === "PENDING" ? "Post now" : "Retry"}
                        </button>
                      </form>
                    )}
                    {post.status !== "SKIPPED" && post.status !== "POSTED" && (
                      <form action={skipSocialPostAction}>
                        <input type="hidden" name="id" value={post.id} />
                        <button
                          type="submit"
                          className="rounded-full border border-line px-3 py-1 text-[10.5px] font-medium text-muted transition hover:border-accent hover:text-accent"
                        >
                          Skip
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {queue.length === 0 && (
            <p className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-xs text-muted">
              Nothing has been queued yet. Publish a story, then it appears here.
            </p>
          )}
        </div>
      </section>

      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Recently published stories
        </h3>
        <div className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
          {recent.map((article) => {
            const counts = article.socialPosts.reduce<Record<string, number>>((acc, post) => {
              acc[post.status] = (acc[post.status] ?? 0) + 1;
              return acc;
            }, {});
            return (
              <div
                key={article.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="line-clamp-1 text-[12.5px] font-medium text-ink">
                    {article.translations[0]?.title ?? article.slug}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {Object.entries(counts)
                      .map(([status, count]) => `${count} ${status.toLowerCase()}`)
                      .join(" · ") || "Not queued"}
                  </p>
                </div>
                <form action={enqueueArticleSocialAction}>
                  <input type="hidden" name="articleId" value={article.id} />
                  <button
                    type="submit"
                    className="rounded-full border border-line px-3 py-1 text-[10.5px] font-medium text-ink-soft transition hover:border-accent hover:text-accent"
                  >
                    Queue & post
                  </button>
                </form>
              </div>
            );
          })}
          {recent.length === 0 && (
            <p className="px-4 py-8 text-center text-xs text-muted">No published stories yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
