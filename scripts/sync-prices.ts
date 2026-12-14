/**
 * Sync global prices into Neon (Frankfurter FX + Yahoo markets).
 *
 *   npx tsx scripts/sync-prices.ts            # last 7 days (daily top-up)
 *   npx tsx scripts/sync-prices.ts --backfill # 30 days; also removes the
 *                                             # old demo readings for auto metrics
 *                                             # and ensures the "World" topic exists
 *
 * In production Vercel Cron hits GET /api/prices/run daily (see vercel.json);
 * this CLI exists for backfills and manual runs. Uses .env locally.
 */
import { PrismaClient } from "@prisma/client";
import { AUTO_METRICS, syncGlobalPrices } from "../src/lib/pricefeed";

const db = new PrismaClient();
const backfill = process.argv.includes("--backfill");

async function ensureWorldTopic() {
  await db.topic.upsert({
    where: { slug: "world" },
    update: {},
    create: {
      slug: "world",
      nameEn: "World",
      nameNe: "विश्व",
      nameDe: "Welt",
      blurbEn: "Politics, markets and big stories from every continent.",
      blurbNe: "हर महादेशका राजनीति, बजार र ठूला समाचारहरू।",
      blurbDe: "Politik, Märkte und große Geschichten von allen Kontinenten.",
      order: 0,
    },
  });
}

/**
 * Nepal/Germany desk readings that have no free public feed (pump prices,
 * average remittance fee). Idempotent: the sync script (re)creates the last
 * 8 daily desk samples ending at the latest known values, so a reseed of
 * the demo content can never silently empty those page sections.
 */
async function ensureDeskSamples() {
  const desk: {
    metric: string; label: string; unit: string; currency: string; region: string; values: number[];
  }[] = [
    { metric: "petrol-kathmandu", label: "Petrol, Kathmandu", unit: "litre", currency: "NPR", region: "NP", values: [170.0, 171.2, 172.0, 173.1, 173.8, 174.6, 175.0, 175.5] },
    { metric: "diesel-kathmandu", label: "Diesel, Kathmandu", unit: "litre", currency: "NPR", region: "NP", values: [162.0, 163.1, 164.0, 165.2, 166.0, 167.1, 167.6, 168.0] },
    { metric: "berlin-petrol", label: "Petrol (E10), Berlin", unit: "litre", currency: "EUR", region: "DE", values: [1.82, 1.84, 1.85, 1.88, 1.87, 1.89, 1.9, 1.91] },
    { metric: "berlin-diesel", label: "Diesel, Berlin", unit: "litre", currency: "EUR", region: "DE", values: [1.78, 1.8, 1.81, 1.83, 1.84, 1.85, 1.86, 1.87] },
    { metric: "remittance-fee", label: "Average remittance fee", unit: "per transfer", currency: "PCT", region: "INTL", values: [3.1, 3.05, 3.02, 3.0, 2.96, 2.94, 2.91, 2.9] },
  ];

  const today = new Date();
  today.setUTCHours(2, 15, 0, 0);
  const rows = desk.flatMap((d) =>
    d.values.map((value, i) => ({
      metric: d.metric,
      label: d.label,
      unit: d.unit,
      currency: d.currency,
      region: d.region,
      value,
      source: "Setu desk",
      recordedAt: new Date(today.getTime() - (d.values.length - 1 - i) * 86400000),
    })),
  );
  await db.pricePoint.createMany({ data: rows, skipDuplicates: true });
  console.log("Desk samples ensured (Nepal/Germany fuel, remittance fee).");
}

async function main() {
  if (backfill) {
    const removed = await db.pricePoint.deleteMany({
      where: { metric: { in: [...AUTO_METRICS] } },
    });
    console.log(`Backfill: removed ${removed.count} existing auto-metric readings (demo samples).`);
    await ensureWorldTopic();
    console.log("World topic ensured.");
  }

  await ensureDeskSamples();
  const result = await syncGlobalPrices({ historyDays: backfill ? 30 : 7 });
  console.log(JSON.stringify(result, null, 2));

  const counts = await db.pricePoint.groupBy({
    by: ["metric"],
    _count: true,
    orderBy: { metric: "asc" },
  });
  console.log("Metrics in DB:", counts.map((c) => `${c.metric}×${c._count}`).join(", "));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
