"use server";

import { revalidatePath } from "next/cache";
import { requireEditor } from "@/lib/auth";
import { db } from "@/lib/db";
import { enqueueSocialPosts, processSocialQueue, publishSocialPost } from "@/lib/social";

export async function publishSocialPostAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await publishSocialPost(id);
  revalidatePath("/[locale]/admin/social", "page");
}

export async function skipSocialPostAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.socialPost
    .update({ where: { id }, data: { status: "SKIPPED", error: "Skipped by the desk." } })
    .catch(() => undefined);
  revalidatePath("/[locale]/admin/social", "page");
}

export async function processSocialQueueAction() {
  await requireEditor();
  await processSocialQueue(10);
  revalidatePath("/[locale]/admin/social", "page");
}

/** Queue an already-published story again (for example after connecting a page). */
export async function enqueueArticleSocialAction(formData: FormData) {
  await requireEditor();
  const articleId = String(formData.get("articleId") ?? "");
  if (!articleId) return;
  await enqueueSocialPosts(articleId);
  await processSocialQueue(5);
  revalidatePath("/[locale]/admin/social", "page");
}
