/**
 * Model-free hourly collector (shell automation, no LLM involved).
 *
 *   npx tsx scripts/newsroom-collect-rss.ts [--dry-run]
 *
 * Runs the existing deterministic wire engine (src/lib/wire.ts: RSS fetch +
 * rule-based scoring, no AI) and mirrors the best NEW WireItems into
 * NewsCandidate rows, de-duped against today's candidates. This is the
 * backbone that keeps collection working when no model is available; the
 * agent collector (web search per topic) remains the primary path and both
 * write to the same pool. Records a kind=COLLECT NewsroomRun row.
 * Parse .env (overwrite + strip quotes) BEFORE importing project modules.
 */
import { readFileSync } from "node:fs";

function loadEnv(): void {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (m) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}

function mapTopicSlug(item: { category: string; title: string; summary: string | null }): string {
  // Desk categories from the feed win first: TechCrunch/Ars Technica items
  // are technology stories, Nature items are science — previously these
  // fell through to the keyword rules below and were filed as "world",
  // so the technology (and science) desks never received a candidate and
  // the daily compile's one-per-topic coverage could never fire for them.
  if (item.category === "technology") return "technology";
  if (item.category === "science") return "science";
  if (item.category === "sport") return "sport";
  if (item.category === "economy") return "business";
  if (item.category === "culture") return "culture";
  const hay = `${item.title} ${item.summary ?? ""}`.toLowerCase();
  if (/(nepal|kathmandu|pokhara|nepali)/.test(hay)) return "nepal";
  if (/(germany|berlin|deutschland|munich|hamburg)/.test(hay)) return "germany";
  if (item.category === "conflict") return "politics";
  return "world";
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");

  loadEnv();
  const [{ db }, { runWireEngine }, { recordNewsroomRun, nptToday }, { nptDayStartUtc }] =
    await Promise.all([
      import("../src/lib/db"),
      import("../src/lib/wire"),
      import("../src/lib/push"),
      import("../src/lib/newsroom"),
    ]);

  try {
    const sources = await db.source.findMany({
      where: { enabled: true },
      select: { name: true, category: true },
      orderBy: { name: "asc" },
    });

    if (dryRun) {
      console.log(
        JSON.stringify(
          {
            dryRun: true,
            enabledSources: sources.length,
            sourceNames: sources.map((s) => `${s.name} (${s.category})`),
          },
          null,
          2,
        ),
      );
      return;
    }

    const result = await runWireEngine({ draft: false, digest: false });
    const date = nptToday();
    const dayStart = nptDayStartUtc(date);

    const items = await db.wireItem.findMany({
      where: {
        status: "NEW",
        createdAt: { gte: new Date(Date.now() - 2 * 3_600_000) },
      },
      orderBy: [{ score: "desc" }, { publishedAt: "desc" }],
      take: 200,
      include: { source: { select: { name: true } } },
    });

    // Spread the mirror budget across desks round-robin by mapped topic
    // (best item of each topic first), so high-scoring Nepal items cannot
    // crowd technology/science out of the 15 mirrored slots every run.
    const buckets = new Map<string, Array<(typeof items)[number] & { topicSlug: string }>>();
    for (const item of items) {
      const topicSlug = mapTopicSlug(item);
      const list = buckets.get(topicSlug) ?? [];
      list.push({ ...item, topicSlug });
      buckets.set(topicSlug, list);
    }
    const ordered: Array<(typeof items)[number] & { topicSlug: string }> = [];
    let added = true;
    while (added && ordered.length < 40) {
      added = false;
      for (const list of buckets.values()) {
        const next = list.shift();
        if (next) {
          ordered.push(next);
          added = true;
          if (ordered.length >= 40) break;
        }
      }
    }

    let inserted = 0;
    let dupSkipped = 0;
    for (const item of ordered) {
      if (inserted >= 15) break;
      const dup = await db.newsCandidate.findFirst({
        where: {
          collectedAt: { gte: dayStart },
          OR: [{ url: item.link }, { title: item.title }],
        },
        select: { id: true },
      });
      if (dup) {
        dupSkipped += 1;
        continue;
      }
      const topicSlug = item.topicSlug;
      await db.newsCandidate.create({
        data: {
          title: item.title.slice(0, 300),
          summary: item.summary?.slice(0, 500) ?? null,
          url: item.link,
          sourceName: item.source.name,
          region: topicSlug === "nepal" ? "NEPAL" : "WORLD",
          topicSlug,
          score: item.score,
          status: "NEW",
        },
      });
      inserted += 1;
    }

    const status =
      inserted === 0 && result.newItems === 0 && result.failed > 0 ? "FAILED" : "OK";
    await recordNewsroomRun({
      date,
      kind: "COLLECT",
      status,
      candidatesFound: inserted,
      detail: `rss-shell sources=${result.sources} failed=${result.failed} newItems=${result.newItems} mirrored=${inserted} dupSkipped=${dupSkipped}`,
    });

    console.log(
      JSON.stringify({
        verdict: status,
        sources: result.sources,
        failed: result.failed,
        newItems: result.newItems,
        mirrored: inserted,
        dupSkipped,
        errors: result.errors.slice(0, 5),
      }),
    );
    if (status === "FAILED") process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
