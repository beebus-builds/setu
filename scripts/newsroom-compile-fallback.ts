/**
 * Model-free template fallback compile (shell automation, no LLM involved).
 *
 *   npx tsx scripts/newsroom-compile-fallback.ts [--dry-run] [--date=YYYY-MM-DD]
 *
 * Safety net for the night the 21:45 AI compile produced nothing (e.g. the
 * configured model is unavailable): if today has AI drafts already, or an
 * agent has started marking candidates USED, do nothing. Otherwise build
 * simple ENGLISH template DRAFTs from today's top NewsCandidate rows
 * (summary + named source link, clearly marked for desk review), mark them
 * USED, and send the approval push. The desk expands/translates before
 * publishing — the site's translation fallback shows EN meanwhile.
 * Records kind=COMPILE rows. --dry-run prints the plan and writes nothing.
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
    console.error("usage: newsroom-compile-fallback.ts [--dry-run] [--date=YYYY-MM-DD]");
    process.exitCode = 2;
    return;
  }

  loadEnv();
  const [
    { db },
    { getNewsroomHealth, nptDayStartUtc },
    { recordNewsroomRun, sendPushToAdmins, nptToday },
    { slugify, tagSlug },
  ] = await Promise.all([
    import("../src/lib/db"),
    import("../src/lib/newsroom"),
    import("../src/lib/push"),
    import("../src/lib/validation"),
  ]);

  try {
    const date = dateArg ?? nptToday();
    const dayStart = nptDayStartUtc(date);
    const health = await getNewsroomHealth(date);
    const usedToday = await db.newsCandidate.count({
      where: { status: "USED", usedAt: { gte: dayStart } },
    });

    if (health.draftsTotal > 0) {
      console.log(
        JSON.stringify({ verdict: "SKIPPED_DRAFTS_EXIST", draftsTotal: health.draftsTotal }),
      );
      if (!dryRun) {
        await recordNewsroomRun({
          date,
          kind: "COMPILE",
          status: "SKIPPED",
          draftsCreated: 0,
          detail: "template-fallback not needed: drafts exist",
        });
      }
      return;
    }
    if (usedToday > 0) {
      console.log(
        JSON.stringify({ verdict: "SKIPPED_AGENT_WORKING", usedCandidatesToday: usedToday }),
      );
      if (!dryRun) {
        await recordNewsroomRun({
          date,
          kind: "COMPILE",
          status: "SKIPPED",
          draftsCreated: 0,
          detail: "template-fallback skipped: agent compile appears in progress",
        });
      }
      return;
    }

    const candidates = await db.newsCandidate.findMany({
      where: { status: "NEW", collectedAt: { gte: dayStart } },
      orderBy: { score: "desc" },
    });
    const selected: typeof candidates = [];
    const seenTopics = new Set<string>();
    for (const c of candidates) {
      if (selected.length >= 10) break;
      if (c.topicSlug && !seenTopics.has(c.topicSlug)) {
        selected.push(c);
        seenTopics.add(c.topicSlug);
      }
    }
    for (const c of candidates) {
      if (selected.length >= 10) break;
      if (!selected.includes(c)) selected.push(c);
    }

    if (selected.length === 0) {
      console.log(JSON.stringify({ verdict: "FAILED_NO_CANDIDATES", date }));
      if (!dryRun) {
        await recordNewsroomRun({
          date,
          kind: "COMPILE",
          status: "FAILED",
          draftsCreated: 0,
          detail: "template-fallback: no NEW candidates today",
        });
        process.exitCode = 1;
      }
      return;
    }

    if (dryRun) {
      console.log(
        JSON.stringify(
          {
            dryRun: true,
            verdict: "WOULD_COMPILE_TEMPLATE",
            date,
            plan: selected.map((c) => ({
              title: c.title,
              topicSlug: c.topicSlug,
              score: c.score,
              sourceName: c.sourceName,
              url: c.url,
            })),
          },
          null,
          2,
        ),
      );
      return;
    }

    const author = await db.user.findFirst({
      where: { role: { in: ["ADMIN", "EDITOR"] } },
      orderBy: { role: "asc" },
      select: { id: true },
    });
    if (!author) {
      console.log(JSON.stringify({ verdict: "FAILED_NO_AUTHOR", date }));
      await recordNewsroomRun({
        date,
        kind: "COMPILE",
        status: "FAILED",
        draftsCreated: 0,
        detail: "template-fallback: no ADMIN/EDITOR author exists",
      });
      process.exitCode = 1;
      return;
    }

    const topics = await db.topic.findMany({ select: { id: true, slug: true } });
    const topicBySlug = new Map(topics.map((t) => [t.slug, t.id] as const));

    const created: string[] = [];
    for (const c of selected) {
      const base = slugify(c.title) || "story";
      const slug = `${date}-${base}-${c.id.slice(-6)}`;
      const existing = await db.article.findUnique({ where: { slug }, select: { id: true } });
      if (existing) continue;

      const summary = (c.summary ?? c.title).slice(0, 300);
      const body = [
        summary,
        "",
        `**Source:** [${c.sourceName ?? "Original report"}](${c.url ?? "#"})`,
        "",
        "*Automatically drafted from public sources while AI editing was unavailable. The Setu desk verifies the facts, expands this story and adds Nepali and German translations before publication.*",
      ].join("\n");
      const tagName = c.sourceName ?? "Wire";

      const article = await db.article.create({
        data: {
          slug,
          topicId:
            topicBySlug.get(c.topicSlug ?? "") ??
            topicBySlug.get(c.region === "NEPAL" ? "nepal" : "world") ??
            null,
          authorId: author.id,
          status: "DRAFT",
          origin: "AI",
          translations: {
            create: { locale: "en", title: c.title.slice(0, 200), summary, body },
          },
          tags: {
            create: [
              {
                tag: {
                  connectOrCreate: {
                    where: { slug: tagSlug(tagName) },
                    create: { slug: tagSlug(tagName), name: tagName },
                  },
                },
              },
            ],
          },
        },
        select: { slug: true },
      });
      await db.newsCandidate.update({
        where: { id: c.id },
        data: { status: "USED", usedAt: new Date() },
      });
      created.push(article.slug);
    }

    await recordNewsroomRun({
      date,
      kind: "COMPILE",
      status: created.length > 0 ? "OK" : "FAILED",
      draftsCreated: created.length,
      detail: "template-fallback (model-free)",
    });

    let push: Awaited<ReturnType<typeof sendPushToAdmins>> | null = null;
    if (created.length > 0) {
      push = await sendPushToAdmins({
        title: `Today's ${created.length} drafts are ready`,
        body: "Template fallback drafts (no AI editing tonight) — tap Approve & publish, or Review drafts first.",
        url: "/en/admin/articles?status=DRAFT",
        approveDate: date,
        tag: `setu-daily-${date}`,
      });
    }

    console.log(
      JSON.stringify({
        verdict: created.length > 0 ? "OK_TEMPLATE_FALLBACK" : "FAILED_NO_DRAFTS_CREATED",
        date,
        draftsCreated: created.length,
        slugs: created,
        push,
      }),
    );
    if (created.length === 0) process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
