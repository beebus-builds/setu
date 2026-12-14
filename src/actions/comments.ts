"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { commentSchema } from "@/lib/validation";
import { isLocale, defaultLocale } from "@/lib/i18n";

export type CommentState = { ok?: boolean; error?: string } | null;

export async function submitCommentAction(
  _prev: CommentState,
  formData: FormData,
): Promise<CommentState> {
  const user = await getCurrentUser();
  if (!user) return { error: "AUTH" };

  const parsed = commentSchema.safeParse({
    articleId: formData.get("articleId"),
    parentId: formData.get("parentId") || null,
    body: formData.get("body"),
  });
  if (!parsed.success) return { error: "INVALID" };

  const article = await db.article.findFirst({
    where: { id: parsed.data.articleId, status: "PUBLISHED", demo: false },
    select: { id: true, slug: true },
  });
  if (!article) return { error: "NOT_FOUND" };

  // Only reply to an approved comment on the same article.
  if (parsed.data.parentId) {
    const parent = await db.comment.findFirst({
      where: {
        id: parsed.data.parentId,
        articleId: article.id,
        status: "APPROVED",
        parentId: null,
      },
      select: { id: true },
    });
    if (!parent) return { error: "INVALID" };
  }

  await db.comment.create({
    data: {
      articleId: article.id,
      userId: user.id,
      parentId: parsed.data.parentId ?? null,
      body: parsed.data.body,
      status: "PENDING",
    },
  });

  const rawLocale = formData.get("locale");
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;
  revalidatePath(`/${locale}/news/${article.slug}`);

  return { ok: true };
}

export async function moderateCommentAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "EDITOR" && user.role !== "ADMIN")) throw new Error("FORBIDDEN");

  const commentId = String(formData.get("commentId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!["APPROVED", "REJECTED", "PENDING"].includes(decision)) return;

  await db.comment.update({
    where: { id: commentId },
    data: { status: decision, moderatedById: user.id },
  });

  revalidatePath("/[locale]/admin/comments", "page");
  revalidatePath("/[locale]/news/[slug]", "page");
}

export async function deleteOwnCommentAction(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");

  const commentId = String(formData.get("commentId") ?? "");
  await db.comment.deleteMany({ where: { id: commentId, userId: user.id } });
  revalidatePath("/[locale]/news/[slug]", "page");
  revalidatePath("/[locale]/admin/comments", "page");
}
