import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { safeEqual } from "@/lib/auth";
import { sendPushToAdmins, type PushPayload } from "@/lib/push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST { title, body, url?, tag?, approveDate? } — send a push notification
 * to all subscribed admins. Authorised by an ADMIN session cookie or by
 * `Authorization: Bearer $CRON_SECRET` (used by scheduled jobs).
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const bearer = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  const bySecret = Boolean(secret && bearer && safeEqual(bearer, secret));
  if (!bySecret) {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }

  let body: Partial<PushPayload>;
  try {
    body = (await request.json()) as Partial<PushPayload>;
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const title = typeof body.title === "string" ? body.title.slice(0, 120) : "";
  const text = typeof body.body === "string" ? body.body.slice(0, 300) : "";
  if (!title || !text) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const result = await sendPushToAdmins({
    title,
    body: text,
    url: typeof body.url === "string" ? body.url.slice(0, 300) : undefined,
    tag: typeof body.tag === "string" ? body.tag.slice(0, 100) : undefined,
    approveDate:
      typeof body.approveDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.approveDate)
        ? body.approveDate
        : undefined,
  });
  return NextResponse.json(result, { status: result.configured ? 200 : 503 });
}
