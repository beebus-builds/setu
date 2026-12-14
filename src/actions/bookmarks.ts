"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function toggleBookmarkAction(
  articleId: string,
): Promise<{ saved: boolean } | { error: "AUTH" | "NOT_FOUND" }> {
  const user = await getCurrentUser();
  if (!user) return { error: "AUTH" };

  const article = await db.article.findFirst({
    where: { id: articleId, status: "PUBLISHED", demo: false },
    select: { id: true },
  });
  if (!article) return { error: "NOT_FOUND" };

  const existing = await db.bookmark.findUnique({
    where: { userId_articleId: { userId: user.id, articleId } },
  });

  if (existing) {
    await db.bookmark.delete({
      where: { userId_articleId: { userId: user.id, articleId } },
    });
    revalidatePath("/[locale]/account", "page");
    return { saved: false };
  }

  await db.bookmark.create({ data: { userId: user.id, articleId } });
  revalidatePath("/[locale]/account", "page");
  return { saved: true };
}
