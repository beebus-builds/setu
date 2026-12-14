import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const arts = await db.article.findMany({
    where: { origin: "WIRE" },
    orderBy: { createdAt: "desc" },
    include: {
      translations: { where: { locale: "en" }, select: { title: true, summary: true } },
      tags: { include: { tag: true } },
    },
  });
  console.log("wire articles:", arts.length);
  for (const a of arts) {
    console.log("-", a.status, a.topicId ? "topic" : "no-topic", "|", a.translations[0]?.title?.slice(0, 90), "|", a.tags.map((t) => t.tag.name).join(","));
  }
  console.log("wire items", await db.wireItem.groupBy({ by: ["status"], _count: true }));
  console.log(
    await db.source.findMany({
      select: { name: true, lastError: true, _count: { select: { items: true } } },
    }),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
