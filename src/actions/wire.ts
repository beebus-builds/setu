"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireEditor } from "@/lib/auth";
import { db } from "@/lib/db";
import { firstError, sourceInputSchema } from "@/lib/validation";
import { draftArticleFromItem, runWireEngine } from "@/lib/wire";

export type SourceFormState = { error?: string; ok?: boolean } | null;

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function addSourceAction(
  _prev: SourceFormState,
  formData: FormData,
): Promise<SourceFormState> {
  await requireEditor();

  const parsed = sourceInputSchema.safeParse({
    name: str(formData, "name"),
    url: str(formData, "url"),
    siteUrl: str(formData, "siteUrl"),
    category: str(formData, "category") || "world",
    language: str(formData, "language") || "en",
    autoDraft: formData.get("autoDraft") === "on",
    autoPublish: formData.get("autoPublish") === "on",
  });

  if (!parsed.success) return { error: firstError(parsed.error) };

  try {
    await db.source.create({
      data: {
        ...parsed.data,
        siteUrl: parsed.data.siteUrl || null,
      },
    });
  } catch {
    return { error: "That feed URL is already in the list." };
  }

  revalidatePath("/[locale]/admin/wire", "page");
  return { ok: true };
}

export async function toggleSourceAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  const field = String(formData.get("field") ?? "");
  const value = String(formData.get("value") ?? "") === "1";
  if (!id || !["enabled", "autoDraft", "autoPublish"].includes(field)) return;

  await db.source
    .update({ where: { id }, data: { [field]: value } })
    .catch(() => undefined);
  revalidatePath("/[locale]/admin/wire", "page");
}

export async function deleteSourceAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.source.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/[locale]/admin/wire", "page");
}

export async function draftWireItemAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  const locale = String(formData.get("locale") ?? "en");
  if (!id) return;

  const created = await draftArticleFromItem(id);
  revalidatePath("/[locale]/admin/wire", "page");
  revalidatePath("/[locale]/admin/articles", "page");

  if (created) {
    redirect(`/${locale}/admin/articles/${created.articleId}?saved=1`);
  }
}

export async function ignoreWireItemAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.wireItem
    .update({ where: { id }, data: { status: "IGNORED" } })
    .catch(() => undefined);
  revalidatePath("/[locale]/admin/wire", "page");
}

export async function restoreWireItemAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.wireItem
    .updateMany({ where: { id, articleId: null }, data: { status: "NEW" } })
    .catch(() => undefined);
  revalidatePath("/[locale]/admin/wire", "page");
}

/** Manual trigger for the same job a cron would call. */
export async function runEngineAction(formData: FormData) {
  await requireEditor();
  const locale = String(formData.get("locale") ?? "en");
  const result = await runWireEngine({ draft: true, digest: true });

  revalidatePath("/[locale]/admin/wire", "page");
  revalidatePath("/[locale]/admin/articles", "page");
  revalidatePath("/[locale]", "page");
  revalidatePath("/sitemap.xml");

  const params = new URLSearchParams({
    ran: "1",
    new: String(result.newItems),
    drafted: String(result.drafted),
    failed: String(result.failed),
    pruned: String(result.pruned),
    digest: result.digest ? "1" : "0",
  });
  redirect(`/${locale}/admin/wire?${params.toString()}`);
}
