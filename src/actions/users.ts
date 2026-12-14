"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, isRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { isLocale } from "@/lib/i18n";

export async function updateUserRoleAction(formData: FormData) {
  const actor = await getCurrentUser();
  if (!actor || actor.role !== "ADMIN") throw new Error("FORBIDDEN");

  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!isRole(role) || !userId) return;

  // An admin cannot lock themselves out of the newsroom.
  if (userId === actor.id && role !== "ADMIN") return;

  const target = await db.user.findUnique({ where: { id: userId }, select: { role: true } });
  if (!target) return;

  if (target.role === "ADMIN" && role !== "ADMIN") {
    const admins = await db.user.count({ where: { role: "ADMIN" } });
    if (admins <= 1) return;
  }

  await db.user.update({ where: { id: userId }, data: { role } });

  const rawLocale = formData.get("locale");
  if (isLocale(rawLocale)) revalidatePath(`/${rawLocale}/admin/users`);
  revalidatePath("/[locale]/admin/users", "page");
}
