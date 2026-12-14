import NepaliDate from "nepali-date-converter";
import { db } from "@/lib/db";
import type { Locale } from "@/lib/i18n";
import {
  isRegion,
  monthName,
  seedEvents,
  type EventKind,
  type Region,
  type SeedEvent,
} from "@/lib/holidays";

export type CalendarEventView = {
  id: string;
  dateKey: string;
  endDateKey?: string;
  region: Region;
  kind: EventKind;
  title: string;
  note?: string;
  source?: string;
  managed: boolean;
};

export function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function parseDateKey(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

export function monthKey(date: Date) {
  return date.toISOString().slice(0, 7);
}

export function isValidMonthKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function titleFor(
  event: Pick<SeedEvent, "titleEn" | "titleNe" | "titleDe">,
  locale: Locale,
) {
  return locale === "ne" ? event.titleNe : locale === "de" ? event.titleDe : event.titleEn;
}

export async function getCalendarEvents(
  start: Date,
  end: Date,
  locale: Locale,
  options: { region?: Region; includePending?: boolean } = {},
): Promise<CalendarEventView[]> {
  const { region, includePending = false } = options;

  const staticEvents = seedEvents(start, end)
    .filter((event) => !region || event.region === region)
    .map((event) => ({
      id: event.id,
      dateKey: event.date,
      endDateKey: event.endDate,
      region: event.region,
      kind: event.kind,
      title: titleFor(event, locale),
      note: event.noteEn,
      source: event.source,
      managed: false,
    }));

  const managed = await db.calendarEvent.findMany({
    where: {
      date: { gte: start, lte: end },
      ...(region ? { region } : {}),
      ...(includePending ? {} : { status: "APPROVED" }),
    },
    orderBy: { date: "asc" },
  });

  const managedEvents: CalendarEventView[] = managed
    .filter((event) => isRegion(event.region))
    .map((event) => ({
      id: event.id,
      dateKey: dateKey(event.date),
      endDateKey: event.endDate ? dateKey(event.endDate) : undefined,
      region: event.region as Region,
      kind: (["HOLIDAY", "FESTIVAL", "OBSERVANCE", "COMMUNITY"].includes(event.kind)
        ? event.kind
        : "COMMUNITY") as EventKind,
      title:
        locale === "ne" ? event.titleNe : locale === "de" ? event.titleDe : event.titleEn,
      note:
        (locale === "ne" ? event.noteNe : locale === "de" ? event.noteDe : event.noteEn) ??
        undefined,
      source: event.source ?? undefined,
      managed: true,
    }));

  return [...staticEvents, ...managedEvents].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

export function groupByDay(events: CalendarEventView[]) {
  const map = new Map<string, CalendarEventView[]>();
  for (const event of events) {
    const list = map.get(event.dateKey) ?? [];
    list.push(event);
    map.set(event.dateKey, list);
  }
  return map;
}

export function monthGrid(month: string, weekStartsOn: 0 | 1) {
  const [year, monthNumber] = month.split("-").map(Number);
  const monthIndex = monthNumber - 1;
  const first = new Date(Date.UTC(year, monthIndex, 1));
  const last = new Date(Date.UTC(year, monthIndex + 1, 0));

  const offset = (first.getUTCDay() - weekStartsOn + 7) % 7;
  const totalCells = Math.ceil((offset + last.getUTCDate()) / 7) * 7;
  const start = new Date(first);
  start.setUTCDate(1 - offset);

  const days: { date: Date; inMonth: boolean; key: string }[] = [];
  for (let index = 0; index < totalCells; index += 1) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    days.push({ date, inMonth: date.getUTCMonth() === monthIndex, key: dateKey(date) });
  }

  return { year, monthIndex, first, last, days };
}

export function shiftMonth(month: string, delta: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return monthKey(shifted);
}

export function nextEvents(events: CalendarEventView[], from: Date, limit = 6) {
  const today = dateKey(from);
  return events.filter((event) => event.dateKey >= today).slice(0, limit);
}

/** Upcoming approved dates across every region (or one region). */
export async function getUpcomingEvents(
  locale: Locale,
  options: { from?: Date; days?: number; region?: Region; limit?: number } = {},
) {
  const { from = new Date(), days = 120, region, limit = 8 } = options;
  const start = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + days);

  const events = await getCalendarEvents(start, end, locale, { region });
  return nextEvents(events, from, limit);
}

/** Everything the newsroom needs to manage dates and review submissions. */
export async function getCalendarAdminData() {
  const [pending, managed] = await Promise.all([
    db.calendarEvent.findMany({
      where: { status: "PENDING" },
      orderBy: { date: "asc" },
      include: { createdBy: { select: { name: true, email: true } } },
    }),
    db.calendarEvent.findMany({
      where: { status: { in: ["APPROVED", "REJECTED"] } },
      orderBy: { date: "asc" },
      take: 100,
      include: { createdBy: { select: { name: true, email: true } } },
    }),
  ]);

  return { pending, managed };
}

export function monthLabel(month: string, locale: Locale) {
  const [year, monthNumber] = month.split("-").map(Number);
  return `${monthName(monthNumber - 1, locale)} ${year}`;
}

/** Today in Bikram Sambat, e.g. "Monday 28, Mangsir 2083" (or Devanagari). */
export function bikramSambat(date: Date, locale: Locale) {
  const bs = new NepaliDate(date);
  return {
    long: bs.format("ddd DD, MMMM YYYY", locale === "ne" ? "np" : "en"),
    numeric: bs.format("YYYY-MM-DD"),
  };
}

function icsEscape(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export async function buildCalendarIcs(region?: Region, year = new Date().getUTCFullYear()) {
  const safeYear = Number.isFinite(year) ? Math.min(2100, Math.max(2000, Math.trunc(year))) : new Date().getUTCFullYear();
  const start = new Date(Date.UTC(safeYear - 1, 0, 1));
  const end = new Date(Date.UTC(safeYear + 5, 11, 31));
  const events = await getCalendarEvents(start, end, "en", { region });

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Setu//Calendar//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:Setu · Nepal, Germany & the World",
  ];

  for (const event of events) {
    const end = parseDateKey(event.endDateKey ?? event.dateKey);
    end.setUTCDate(end.getUTCDate() + 1);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@setu.news`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
      `DTSTART;VALUE=DATE:${event.dateKey.replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${dateKey(end).replace(/-/g, "")}`,
      `SUMMARY:${icsEscape(event.title)}`,
      `CATEGORIES:${event.region}`,
      `DESCRIPTION:${icsEscape([event.note, event.source].filter(Boolean).join(" — "))}`,
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
