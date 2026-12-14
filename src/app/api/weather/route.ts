import { NextResponse } from "next/server";
import { getWeather } from "@/lib/weather";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const weather = await getWeather().catch(() => null);
  return NextResponse.json(
    { ok: Boolean(weather), weather },
    {
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=1800",
      },
    },
  );
}
