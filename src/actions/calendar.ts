"use server";

import { revalidatePath } from "next/cache";
import { requireEditor, requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  calendarEventSchema,
  communityEventSchema,
  firstError,
} from "@/lib/validation";

export type CalendarFormState = { error?: string; ok?: boolean; message?: string } | null;

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function day(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function revalidateCalendar() {
  revalidatePath("/[locale]/calendar", "page");
  revalidatePath("/[locale]/admin/calendar", "page");
  revalidatePath("/sitemap.xml");
}

/** Readers can propose community dates; they enter the moderation queue. */
export async function submitCalendarEventAction(
  _prev: CalendarFormState,
  formData: FormData,
): Promise<CalendarFormState> {
  let user;
  try {
    user = await requireUser();
  } catch {
    return { error: "Sign in to submit an event for the calendar." };
  }

  const parsed = communityEventSchema.safeParse({
    date: str(formData, "date"),
    region: str(formData, "region"),
    kind: str(formData, "kind") || "COMMUNITY",
    title: str(formData, "title"),
    note: str(formData, "note"),
  });

  if (!parsed.success) return { error: firstError(parsed.error) };

  await db.calendarEvent.create({
    data: {
      date: day(parsed.data.date),
      region: parsed.data.region,
      kind: parsed.data.kind,
      titleEn: parsed.data.title,
      titleNe: parsed.data.title,
      titleDe: parsed.data.title,
      noteEn: parsed.data.note || null,
      noteNe: parsed.data.note || null,
      noteDe: parsed.data.note || null,
      source: "Community submission",
      status: "PENDING",
      createdById: user.id,
    },
  });

  revalidateCalendar();
  return {
    ok: true,
    message: "Thank you — the desk will review your event before it appears.",
  };
}

/** Desk-created dates are published immediately. */
export async function createCalendarEventAction(
  _prev: CalendarFormState,
  formData: FormData,
): Promise<CalendarFormState> {
  let user;
  try {
    user = await requireEditor();
  } catch {
    return { error: "Only editors can add dates to the calendar." };
  }

  const parsed = calendarEventSchema.safeParse({
    date: str(formData, "date"),
    endDate: str(formData, "endDate"),
    region: str(formData, "region"),
    kind: str(formData, "kind") || "COMMUNITY",
    titleEn: str(formData, "titleEn"),
    titleNe: str(formData, "titleNe"),
    titleDe: str(formData, "titleDe"),
    noteEn: str(formData, "noteEn"),
    noteNe: str(formData, "noteNe"),
    noteDe: str(formData, "noteDe"),
    source: str(formData, "source"),
  });

  if (!parsed.success) return { error: firstError(parsed.error) };

  const endDate = parsed.data.endDate ? day(parsed.data.endDate) : null;

  await db.calendarEvent.create({
    data: {
      date: day(parsed.data.date),
      endDate,
      region: parsed.data.region,
      kind: parsed.data.kind,
      titleEn: parsed.data.titleEn,
      titleNe: parsed.data.titleNe,
      titleDe: parsed.data.titleDe,
      noteEn: parsed.data.noteEn || null,
      noteNe: parsed.data.noteNe || null,
      noteDe: parsed.data.noteDe || null,
      source: parsed.data.source || null,
      status: "APPROVED",
      createdById: user.id,
    },
  });

  revalidateCalendar();
  return { ok: true, message: "Date added to the calendar." };
}

export async function reviewCalendarEventAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !["APPROVED", "REJECTED", "PENDING"].includes(status)) return;

  await db.calendarEvent.update({ where: { id }, data: { status } }).catch(() => undefined);
  revalidateCalendar();
}

export async function deleteCalendarEventAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.calendarEvent.delete({ where: { id } }).catch(() => undefined);
  revalidateCalendar();
}
