import { notFound } from "next/navigation";
import Link from "next/link";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import { getWireStats } from "@/lib/wire";
import {
  deleteSourceAction,
  draftWireItemAction,
  ignoreWireItemAction,
  restoreWireItemAction,
  runEngineAction,
  toggleSourceAction,
} from "@/actions/wire";
import SourceForm from "@/components/admin/SourceForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function ago(date: Date) {
  const hours = Math.round((Date.now() - date.getTime()) / 3_600_000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

const statusStyle: Record<string, string> = {
  NEW: "bg-accent/10 text-accent",
  DRAFTED: "bg-jade/10 text-jade",
  IGNORED: "bg-paper-deep text-muted",
};

export default async function AdminWirePage({ params, searchParams }: PageProps) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const [stats, sources] = await Promise.all([
    getWireStats(),
    db.source.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { items: true } } },
    }),
  ]);

  const ran = query.ran === "1";
  const readParam = (key: string) => {
    const value = query[key];
    return Array.isArray(value) ? value[0] : value ?? "0";
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink">Wire engine</h2>
          <p className="mt-0.5 max-w-2xl text-[12px] text-muted">
            Pulls public RSS/Atom feeds, scores items for Nepal, Germany, the diaspora and the beats
            below, then drafts attributed English stories for review. Nothing is published without an
            editor unless a source explicitly opts in.
          </p>
        </div>
        <form action={runEngineAction}>
          <input type="hidden" name="locale" value={locale} />
          <button
            type="submit"
            className="rounded-full bg-accent px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-accent-dark"
          >
            ▶ Run engine now
          </button>
        </form>
      </div>

      {ran && (
        <div className="rounded-xl border border-jade/25 bg-jade/5 p-4 text-[12px] text-jade">
          <p className="font-semibold">Engine finished.</p>
          <p className="mt-1">
            {readParam("new")} new wire items · {readParam("drafted")} drafts created ·{" "}
            {readParam("failed")} feeds failed · {readParam("pruned")} stale items pruned · daily
            brief {readParam("digest") === "1" ? "drafted" : "not needed"}.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Sources", value: stats.sources },
          { label: "New items", value: stats.newItems },
          { label: "Drafted", value: stats.drafted },
          { label: "Social pending", value: stats.pendingSocial },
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
          Latest wire items
        </h3>
        <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface">
          <table className="w-full text-left text-[12px]">
            <thead className="border-b border-line text-[10px] uppercase tracking-[0.1em] text-muted">
              <tr>
                <th className="px-3 py-2">Story</th>
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">Beat</th>
                <th className="px-3 py-2 text-right">Score</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {stats.latestItems.map((item) => (
                <tr key={item.id}>
                  <td className="max-w-md px-3 py-2">
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="line-clamp-1 font-medium text-ink hover:text-accent"
                    >
                      {item.title}
                    </a>
                    <p className="mt-0.5 text-[10px] text-muted">
                      {ago(item.publishedAt)}
                      {item.summary ? ` · ${item.summary.slice(0, 80)}…` : ""}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted">{item.source.name}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-muted">{item.category}</td>
                  <td className="px-3 py-2 text-right tabular-nums text-ink">{item.score}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        statusStyle[item.status] ?? "bg-paper-deep text-muted"
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    {item.articleId ? (
                      <Link
                        href={`/${locale}/admin/articles/${item.articleId}`}
                        className="text-[11px] font-medium text-accent hover:underline"
                      >
                        Open draft →
                      </Link>
                    ) : item.status === "IGNORED" ? (
                      <form action={restoreWireItemAction} className="inline">
                        <input type="hidden" name="id" value={item.id} />
                        <button
                          type="submit"
                          className="text-[11px] font-medium text-muted hover:text-accent"
                        >
                          Restore
                        </button>
                      </form>
                    ) : (
                      <div className="flex justify-end gap-2">
                        <form action={draftWireItemAction} className="inline">
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="locale" value={locale} />
                          <button
                            type="submit"
                            className="rounded-full bg-ink px-2.5 py-1 text-[10.5px] font-semibold text-paper transition hover:bg-accent"
                          >
                            Draft
                          </button>
                        </form>
                        <form action={ignoreWireItemAction} className="inline">
                          <input type="hidden" name="id" value={item.id} />
                          <button
                            type="submit"
                            className="rounded-full border border-line px-2.5 py-1 text-[10.5px] font-medium text-muted transition hover:border-accent hover:text-accent"
                          >
                            Ignore
                          </button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {stats.latestItems.length === 0 && (
            <p className="px-4 py-10 text-center text-xs text-muted">
              No wire items yet. Run the engine to fetch the configured feeds.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Add a feed
        </h3>
        <p className="mt-1 text-[11px] text-muted">
          Only store feeds you are allowed to quote and link. Setu stores the headline, a short
          excerpt and the link with attribution.
        </p>
        <div className="mt-4">
          <SourceForm />
        </div>
      </section>

      <section>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Sources · {sources.length}
        </h3>
        <div className="mt-3 space-y-2">
          {sources.map((source) => (
            <div
              key={source.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3.5"
            >
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-ink">
                  {source.name}{" "}
                  <span className="ml-1 text-[10px] font-normal uppercase tracking-wider text-muted">
                    {source.category}
                  </span>
                </p>
                <p className="max-w-md truncate text-[10.5px] text-muted">{source.url}</p>
                <p className="mt-0.5 text-[10px] text-muted">
                  {source._count.items} items · last fetch{" "}
                  {source.lastFetchedAt ? ago(source.lastFetchedAt) : "never"}
                  {source.lastError ? ` · error: ${source.lastError}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["enabled", "On", "Off", source.enabled],
                    ["autoDraft", "Draft", "No draft", source.autoDraft],
                    ["autoPublish", "Auto-publish", "Review only", source.autoPublish],
                  ] as const
                ).map(([field, onLabel, offLabel, value]) => (
                  <form action={toggleSourceAction} key={field}>
                    <input type="hidden" name="id" value={source.id} />
                    <input type="hidden" name="field" value={field} />
                    <input type="hidden" name="value" value={value ? "0" : "1"} />
                    <button
                      type="submit"
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition ${
                        value
                          ? "border-jade/30 bg-jade/10 text-jade"
                          : "border-line bg-surface text-muted hover:border-accent hover:text-accent"
                      }`}
                    >
                      {value ? onLabel : offLabel}
                    </button>
                  </form>
                ))}
                <form action={deleteSourceAction}>
                  <input type="hidden" name="id" value={source.id} />
                  <ConfirmSubmitButton
                    message={`Remove ${source.name} from the wire? Its stored items are deleted too.`}
                    className="rounded-full p-1.5 text-muted transition hover:bg-accent/10 hover:text-accent"
                  />
                </form>
              </div>
            </div>
          ))}
          {sources.length === 0 && (
            <p className="rounded-lg border border-dashed border-line px-4 py-8 text-center text-xs text-muted">
              No feeds yet — add BBC, DW, Kathmandu Post or any trusted RSS.
            </p>
          )}
        </div>
      </section>

      <p className="text-[11px] leading-relaxed text-muted">
        Schedule the engine by calling{" "}
        <code className="rounded bg-paper-deep px-1 py-0.5">GET /api/engine/run</code> with{" "}
        <code className="rounded bg-paper-deep px-1 py-0.5">Authorization: Bearer $CRON_SECRET</code>{" "}
        from Vercel Cron or any scheduler. Social posting runs from{" "}
        <code className="rounded bg-paper-deep px-1 py-0.5">/api/social/run</code>.
      </p>
    </div>
  );
}
