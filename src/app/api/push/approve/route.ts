import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST { date: "YYYY-MM-DD" } — publish that day's AI draft batch.
 * Called by the service worker's "Approve & publish" notification action;
 * the fetch is same-origin with credentials, so the admin session cookie
 * authorises it. Only an ADMIN session may approve.
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let date: unknown;
  try {
    ({ date } = (await request.json()) as { date?: unknown });
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  }

  const updated = await db.article.updateMany({
    where: {
      status: "DRAFT",
      origin: "AI",
      slug: { startsWith: `${date}-` },
    },
    data: { status: "PUBLISHED", publishedAt: new Date() },
  });
  return NextResponse.json({ ok: true, published: updated.count });
}
