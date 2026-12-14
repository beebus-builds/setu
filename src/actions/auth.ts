"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import {
  createSession,
  destroySession,
  hashPassword,
  requireUser,
  verifyPassword,
} from "@/lib/auth";
import { defaultLocale, isLocale, type Locale } from "@/lib/i18n";
import {
  firstError,
  localePreferenceSchema,
  loginSchema,
  registerSchema,
} from "@/lib/validation";

export type AuthState = { error?: string } | null;

function requestedLocale(formData: FormData): Locale {
  const value = formData.get("locale");
  return isLocale(value) ? value : defaultLocale;
}

/** Only allow same-site redirects. */
function safeNext(formData: FormData, locale: Locale) {
  const next = formData.get("next");
  if (typeof next === "string" && next.startsWith("/") && !next.startsWith("//")) {
    return next;
  }
  return `/${locale}`;
}

export async function signUpAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const locale = requestedLocale(formData);
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "INVALID_INPUT" };
  }

  const existing = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return { error: "EMAIL_TAKEN" };
  }

  const user = await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash: await hashPassword(parsed.data.password),
      locale,
      role: "READER",
    },
  });

  await createSession(user.id);
  redirect(safeNext(formData, locale));
}

export async function signInAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const locale = requestedLocale(formData);
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "INVALID_CREDENTIALS" };
  }

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
    return { error: "INVALID_CREDENTIALS" };
  }

  await createSession(user.id);
  redirect(safeNext(formData, locale));
}

export async function signOutAction() {
  await destroySession();
  redirect("/");
}

export async function updateLocaleAction(formData: FormData) {
  const user = await requireUser();
  const parsed = localePreferenceSchema.safeParse({ locale: formData.get("locale") });
  if (!parsed.success) return;

  await db.user.update({ where: { id: user.id }, data: { locale: parsed.data.locale } });
  revalidatePath(`/${parsed.data.locale}/account`);
  redirect(`/${parsed.data.locale}/account`);
}

export async function updateProfileAction(formData: FormData) {
  const user = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) return;

  await db.user.update({ where: { id: user.id }, data: { name } });
  revalidatePath("/", "layout");
}

export type PasswordState = { ok?: boolean; error?: "CURRENT" | "INVALID" } | null;

export async function changePasswordAction(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const user = await requireUser();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");
  if (next.length < 8 || next.length > 72) return { error: "INVALID" };

  const record = await db.user.findUnique({ where: { id: user.id } });
  if (!record || !(await verifyPassword(current, record.passwordHash))) {
    return { error: "CURRENT" };
  }

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next) },
  });

  // Invalidate every session after a password change, then sign this device in again.
  await db.session.deleteMany({ where: { userId: user.id } });
  await createSession(user.id);
  return { ok: true };
}

export { firstError };
