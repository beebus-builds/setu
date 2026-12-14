import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const articles = await db.article.findMany({
    select: { slug: true, demo: true, status: true, origin: true },
    orderBy: { createdAt: "asc" },
  });
  const users = await db.user.findMany({ select: { email: true, role: true } });
  console.log(JSON.stringify({ articles, users }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
