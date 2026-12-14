import { NextResponse } from "next/server";
import { buildCalendarIcs } from "@/lib/calendar";
import { isRegion } from "@/lib/holidays";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const rawRegion = new URL(request.url).searchParams.get("region");
  const region = isRegion(rawRegion) ? rawRegion : undefined;
  const ics = await buildCalendarIcs(region);

  return new NextResponse(ics, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": 'attachment; filename="setu-calendar.ics"',
      "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
