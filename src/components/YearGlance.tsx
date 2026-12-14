import Link from "next/link";
import type { CalendarEventView } from "@/lib/calendar";
import { monthGrid, monthKey } from "@/lib/calendar";
import { monthName } from "@/lib/holidays";
import type { Locale } from "@/lib/i18n";

const dot: Record<string, string> = {
  HOLIDAY: "bg-accent",
  FESTIVAL: "bg-jade",
  OBSERVANCE: "bg-ink-soft",
  COMMUNITY: "bg-muted",
};

export default function YearGlance({
  year,
  locale,
  weekStartsOn,
  byDay,
  selectedMonth,
  region,
  label,
}: {
  year: number;
  locale: Locale;
  weekStartsOn: 0 | 1;
  byDay: Map<string, CalendarEventView[]>;
  selectedMonth: string;
  region?: string;
  label: string;
}) {
  const today = new Date().toISOString().slice(0, 10);

  return (
    <section aria-label={label} className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
        <h2 className="font-serif text-xl font-semibold text-ink">
          {label} · {year}
        </h2>
        <p className="text-[10.5px] uppercase tracking-[0.14em] text-muted">
          {locale === "ne" ? "नेपाल · जर्मनी · अन्तर्राष्ट्रिय" : locale === "de" ? "Nepal · Deutschland · International" : "Nepal · Germany · International"}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 12 }, (_, index) => {
          const month = monthKey(new Date(Date.UTC(year, index, 1)));
          const grid = monthGrid(month, weekStartsOn);
          const active = month === selectedMonth;
          const eventCount = grid.days.reduce(
            (total, day) => total + (day.inMonth ? (byDay.get(day.key)?.length ?? 0) : 0),
            0,
          );
          return (
            <div
              key={month}
              className={`rounded-lg border p-2 ${
                active ? "border-accent/40 bg-accent/[0.04]" : "border-line bg-surface"
              }`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <Link
                  href={`/${locale}/calendar?month=${month}${region ? `&region=${region}` : ""}`}
                  className="text-[11px] font-semibold text-ink transition hover:text-accent"
                >
                  {monthName(index, locale)}
                </Link>
                <span className="text-[9px] tabular-nums text-muted">{eventCount || ""}</span>
              </div>
              <div className="mt-1 grid grid-cols-7 gap-px text-center">
                {grid.days.map((day) => {
                  const events = day.inMonth ? (byDay.get(day.key) ?? []) : [];
                  return (
                    <span
                      key={day.key}
                      className={`relative flex h-4 items-center justify-center rounded text-[8.5px] tabular-nums ${
                        day.key === today
                          ? "bg-accent font-semibold text-white"
                          : day.inMonth
                            ? events.length
                              ? "font-medium text-ink"
                              : "text-muted"
                            : "text-transparent"
                      }`}
                      title={events.length ? events.map((event) => event.title).join(" · ") : undefined}
                    >
                      {day.date.getUTCDate()}
                      {events.length > 0 && day.key !== today && (
                        <span
                          className={`absolute bottom-0 h-0.5 w-0.5 rounded-full ${dot[events[0].kind] ?? "bg-muted"}`}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
