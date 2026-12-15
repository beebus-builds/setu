/**
 * Nightly newsroom watchdog for one Nepal-Time date.
 *
 *   npx tsx scripts/newsroom-watchdog.ts [--dry-run] [--date=YYYY-MM-DD]
 *
 * Verdicts:
 *   OK                        drafts exist and an approval push already reached >=1 device
 *   OK_RESENT                 drafts exist, no push had landed — this run resent it (same tag)
 *   FAILED_NO_DRAFTS          no AI drafts for the date (fallback compile is the 23:00 agent's job)
 *   FAILED_PUSH_NOT_CONFIGURED / FAILED_NO_SUBSCRIPTIONS / FAILED_PUSH_SEND
 *
 * Real runs record a kind=WATCHDOG NewsroomRun row and exit 1 on FAILED_*.
 * --dry-run only reports what would happen: no send, no log row, exit 0.
 * The resend itself goes through sendPushToAdmins, which logs kind=PUSH.
 * Parse .env (overwrite + strip quotes) BEFORE importing project modules.
 */
import { readFileSync } from "node:fs";

function loadEnv(): void {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  const dateArg = process.argv.find((a) => a.startsWith("--date="))?.slice("--date=".length);
  if (dateArg !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(dateArg)) {
    console.error("usage: newsroom-watchdog.ts [--dry-run] [--date=YYYY-MM-DD]");
    process.exitCode = 2;
    return;
  }

  loadEnv();
  const [{ getNewsroomHealth }, { sendPushToAdmins, recordNewsroomRun, nptToday }, { db }] =
    await Promise.all([
      import("../src/lib/newsroom"),
      import("../src/lib/push"),
      import("../src/lib/db"),
    ]);

  try {
    const targetDate = dateArg ?? nptToday();
    const health = await getNewsroomHealth(targetDate);

    let verdict: string;
    if (health.draftsTotal === 0) verdict = "FAILED_NO_DRAFTS";
    else if (!health.pushConfigured) verdict = "FAILED_PUSH_NOT_CONFIGURED";
    else if (health.adminSubscriptions === 0) verdict = "FAILED_NO_SUBSCRIPTIONS";
    else if (health.pushOkToday) verdict = "OK";
    else verdict = "NEEDS_RESEND";

    if (dryRun) {
      console.log(
        JSON.stringify(
          {
            date: targetDate,
            dryRun: true,
            verdict: verdict === "NEEDS_RESEND" ? "WOULD_RESEND" : verdict,
            draftsTotal: health.draftsTotal,
            draftsDraft: health.draftsDraft,
            draftsPublished: health.draftsPublished,
            candidatesNewToday: health.candidatesNewToday,
            adminSubscriptions: health.adminSubscriptions,
            pushConfigured: health.pushConfigured,
            pushOkToday: health.pushOkToday,
            latestPushRun: health.latestPushRun,
          },
          null,
          2,
        ),
      );
      return;
    }

    let resend: Awaited<ReturnType<typeof sendPushToAdmins>> | null = null;
    let finalVerdict = verdict;
    if (verdict === "NEEDS_RESEND") {
      resend = await sendPushToAdmins({
        title: `Today's ${health.draftsTotal} drafts are ready`,
        body: "Tap Approve & publish to publish today's articles, or Review drafts first.",
        url: "/en/admin/articles?status=DRAFT",
        approveDate: targetDate,
        tag: `setu-daily-${targetDate}`,
      });
      const after = await getNewsroomHealth(targetDate);
      finalVerdict = after.pushOkToday ? "OK_RESENT" : "FAILED_PUSH_SEND";
    }

    await recordNewsroomRun({
      date: targetDate,
      kind: "WATCHDOG",
      status: finalVerdict.startsWith("OK") ? "OK" : "FAILED",
      draftsCreated: health.draftsTotal,
      subscriptions: health.adminSubscriptions,
      pushSent: resend?.sent,
      pushFailed: resend?.failed,
      pushPruned: resend?.pruned,
      pushConfigured: health.pushConfigured,
      detail: finalVerdict,
    });

    const finalHealth = await getNewsroomHealth(targetDate);
    console.log(
      JSON.stringify(
        {
          date: targetDate,
          verdict: finalVerdict,
          draftsTotal: finalHealth.draftsTotal,
          draftsDraft: finalHealth.draftsDraft,
          draftsPublished: finalHealth.draftsPublished,
          pushOkToday: finalHealth.pushOkToday,
          adminSubscriptions: finalHealth.adminSubscriptions,
          pushConfigured: finalHealth.pushConfigured,
          resend,
          latestPushRun: finalHealth.latestPushRun,
        },
        null,
        2,
      ),
    );
    if (finalVerdict.startsWith("FAILED")) process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
