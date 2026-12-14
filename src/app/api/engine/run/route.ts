import { NextResponse } from "next/server";
import { getCurrentUser, roleRank } from "@/lib/auth";
import { processSocialQueue } from "@/lib/social";
import { runWireEngine } from "@/lib/wire";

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

  const url = new URL(request.url);
  const draft = url.searchParams.get("draft") !== "0";
  const digest = url.searchParams.get("digest") !== "0";
  const social = url.searchParams.get("social") !== "0";

  try {
    const engine = await runWireEngine({ draft, digest });
    const socialResult = social ? await processSocialQueue(10) : null;
    return NextResponse.json({ ok: true, engine, social: socialResult });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Engine run failed",
      },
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
