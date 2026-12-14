import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser, roleRank } from "@/lib/auth";
import { syncGlobalPrices } from "@/lib/pricefeed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const header = request.headers.get("authorization") ?? "";
    const url = new URL(request.url);
    if (header === `Bearer ${secret}` || url.searchParams.get("secret") === secret) {
      return true;
    }
  }

  const user = await getCurrentUser();
  return Boolean(user && roleRank[user.role] >= roleRank.EDITOR);
}

async function handle(request: Request) {
  if (!(await authorized(request))) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const result = await syncGlobalPrices({ historyDays: 7 });
    revalidatePath("/[locale]/prices", "page");
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Price sync failed" },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  return handle(request);
}

export async function POST(request: Request) {
  return handle(request);
}
