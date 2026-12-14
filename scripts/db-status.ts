import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const [articles, users, topics, sources, calendar, prices, social] = await Promise.all([
    db.article.count(),
    db.user.count(),
    db.topic.count(),
    db.source.count(),
    db.calendarEvent.count(),
    db.pricePoint.count(),
    db.socialPost.count(),
  ]);
  console.log({ articles, users, topics, sources, calendar, prices, social });

  const columns = await db.$queryRawUnsafe<{ column_name: string }[]>(
    `select column_name from information_schema.columns where table_name = 'CalendarEvent'`,
  );
  console.log(columns.map((column) => column.column_name));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
