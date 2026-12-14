import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The automatic wire-news engine has been decommissioned. Setu is now written
 * manually in the newsroom; this endpoint is kept only so old cron jobs and
 * bookmarks fail clearly instead of silently drafting stories.
 */
function retired() {
  return NextResponse.json(
    {
      ok: false,
      error: "Wire engine decommissioned. Publish manually in the newsroom.",
    },
    { status: 410 },
  );
}

export async function GET() {
  return retired();
}

export async function POST() {
  return retired();
}
