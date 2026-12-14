"use server";

import { revalidatePath } from "next/cache";
import { requireEditor } from "@/lib/auth";
import { db } from "@/lib/db";
import { topicInputSchema } from "@/lib/validation";

export type TopicState = { error?: string; ok?: boolean } | null;

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function saveTopicAction(_prev: TopicState, formData: FormData): Promise<TopicState> {
  await requireEditor();

  const parsed = topicInputSchema.safeParse({
    slug: str(formData, "slug"),
    nameEn: str(formData, "nameEn"),
    nameNe: str(formData, "nameNe"),
    nameDe: str(formData, "nameDe"),
    blurbEn: str(formData, "blurbEn"),
    blurbNe: str(formData, "blurbNe"),
    blurbDe: str(formData, "blurbDe"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  const id = str(formData, "id") || null;
  const data = {
    slug: parsed.data.slug,
    nameEn: parsed.data.nameEn,
    nameNe: parsed.data.nameNe,
    nameDe: parsed.data.nameDe,
    blurbEn: parsed.data.blurbEn || null,
    blurbNe: parsed.data.blurbNe || null,
    blurbDe: parsed.data.blurbDe || null,
  };

  try {
    if (id) {
      await db.topic.update({ where: { id }, data });
    } else {
      await db.topic.create({ data });
    }
  } catch {
    return { error: "That slug is already taken." };
  }

  revalidatePath("/[locale]/admin/topics", "page");
  revalidatePath("/[locale]/topics", "page");
  revalidatePath("/[locale]", "page");
  return { ok: true };
}

export async function deleteTopicAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  // Articles keep their history; the relation is set to null by the schema.
  await db.topic.delete({ where: { id } }).catch(() => undefined);

  revalidatePath("/[locale]/admin/topics", "page");
  revalidatePath("/[locale]/topics", "page");
}
