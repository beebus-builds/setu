import { db } from "@/lib/db";
import { isPushConfigured, nptToday } from "@/lib/push";

/**
 * Newsroom automation health for one Nepal-Time date: today's AI drafts,
 * hourly-collected candidates, admin push subscriptions and the recorded
 * PUSH/WATCHDOG runs. Shared by scripts/newsroom-status.ts (read-only
 * report) and scripts/newsroom-watchdog.ts (resend when needed), and by
 * the nightly watchdog automations that run those scripts.
 */

export type NewsroomHealth = {
  date: string;
  draftsTotal: number;
  draftsDraft: number;
  draftsPublished: number;
  draftSlugs: string[];
  candidatesNewToday: number;
  adminSubscriptions: number;
  pushConfigured: boolean;
  /** A kind=PUSH run today reached at least one subscribed admin device. */
  pushOkToday: boolean;
  latestPushRun: {
    status: string;
    pushSent: number | null;
    pushFailed: number | null;
    pushPruned: number | null;
    subscriptions: number | null;
    pushConfigured: boolean | null;
    detail: string | null;
    createdAt: Date;
  } | null;
  runsToday: Array<{
    kind: string;
    status: string;
    pushSent: number | null;
    pushFailed: number | null;
    detail: string | null;
    createdAt: Date;
  }>;
};

/** UTC instant of 00:00 Asia/Kathmandu on a YYYY-MM-DD date (Nepal: UTC+5:45, no DST). */
export function nptDayStartUtc(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d) - (5 * 60 + 45) * 60_000);
}

export async function getNewsroomHealth(date: string = nptToday()): Promise<NewsroomHealth> {
  const dayStart = nptDayStartUtc(date);
  const [articles, candidatesNewToday, adminSubscriptions, runs] = await Promise.all([
    db.article.findMany({
      where: { origin: "AI", slug: { startsWith: `${date}-` } },
      select: { slug: true, status: true },
      orderBy: { slug: "asc" },
    }),
    db.newsCandidate.count({
      where: { status: "NEW", collectedAt: { gte: dayStart } },
    }),
    db.pushSubscription.count({ where: { user: { role: "ADMIN" } } }),
    db.newsroomRun.findMany({
      where: { date },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        kind: true,
        status: true,
        pushSent: true,
        pushFailed: true,
        pushPruned: true,
        subscriptions: true,
        pushConfigured: true,
        detail: true,
        createdAt: true,
      },
    }),
  ]);

  const latestPushRun = runs.find((r) => r.kind === "PUSH") ?? null;

  return {
    date,
    draftsTotal: articles.length,
    draftsDraft: articles.filter((a) => a.status === "DRAFT").length,
    draftsPublished: articles.filter((a) => a.status === "PUBLISHED").length,
    draftSlugs: articles.map((a) => a.slug),
    candidatesNewToday,
    adminSubscriptions,
    pushConfigured: isPushConfigured(),
    pushOkToday: runs.some((r) => r.kind === "PUSH" && (r.pushSent ?? 0) > 0),
    latestPushRun,
    runsToday: runs.map((r) => ({
      kind: r.kind,
      status: r.status,
      pushSent: r.pushSent,
      pushFailed: r.pushFailed,
      detail: r.detail,
      createdAt: r.createdAt,
    })),
  };
}
