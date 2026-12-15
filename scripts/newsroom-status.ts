/**
 * Read-only newsroom health report for one Nepal-Time date.
 *
 *   npx tsx scripts/newsroom-status.ts [--date=YYYY-MM-DD]
 *
 * Prints one JSON object (drafts, candidates, subscriptions, push runs).
 * Used by the 23:00 watchdog automation and the morning after-report.
 * DATABASE_URL is quoted in .env, so parse it (overwrite + strip quotes)
 * BEFORE importing any project module that constructs PrismaClient.
 */
import { readFileSync } from "node:fs";

function loadEnv(): void {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

async function main(): Promise<void> {
  const dateArg = process.argv.find((a) => a.startsWith("--date="))?.slice("--date=".length);
  if (dateArg !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(dateArg)) {
    console.error("usage: newsroom-status.ts [--date=YYYY-MM-DD]");
    process.exitCode = 2;
    return;
  }

  loadEnv();
  const [{ getNewsroomHealth }, { db }] = await Promise.all([
    import("../src/lib/newsroom"),
    import("../src/lib/db"),
  ]);
  try {
    const health = await getNewsroomHealth(dateArg);
    console.log(JSON.stringify(health, null, 2));
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
