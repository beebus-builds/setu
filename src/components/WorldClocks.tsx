"use client";

import { useEffect, useState } from "react";
import { htmlLang, type Locale } from "@/lib/i18n";

type City = {
  timeZone: string;
  name: Record<Locale, string>;
};

const CITIES: City[] = [
  { timeZone: "Europe/London", name: { en: "London", ne: "लन्डन", de: "London" } },
  { timeZone: "Asia/Dubai", name: { en: "Dubai", ne: "दुबई", de: "Dubai" } },
  { timeZone: "Asia/Tokyo", name: { en: "Tokyo", ne: "टोकियो", de: "Tokio" } },
  { timeZone: "Australia/Sydney", name: { en: "Sydney", ne: "सिड्नी", de: "Sydney" } },
  { timeZone: "America/New_York", name: { en: "New York", ne: "न्यु योर्क", de: "New York" } },
  { timeZone: "America/Los_Angeles", name: { en: "Los Angeles", ne: "लस एन्जलस", de: "Los Angeles" } },
];

function formatTime(date: Date | null, locale: Locale, timeZone: string) {
  if (!date) return "—:—";
  return new Intl.DateTimeFormat(htmlLang[locale], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(date);
}

function formatDay(date: Date | null, locale: Locale, timeZone: string) {
  if (!date) return "";
  return new Intl.DateTimeFormat(htmlLang[locale], {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone,
  }).format(date);
}

function hourIn(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hour12: false,
    timeZone,
  }).formatToParts(date);
  return Number(parts.find((part) => part.type === "hour")?.value ?? 12) % 24;
}

export default function WorldClocks({ locale, title }: { locale: Locale; title: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section className="rounded-xl border border-line bg-surface p-4" aria-label={title}>
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">{title}</p>
      <ul className="mt-3 divide-y divide-line/70">
        {CITIES.map((city) => {
          const hour = now ? hourIn(now, city.timeZone) : 12;
          const daytime = hour >= 6 && hour < 19;
          return (
            <li key={city.timeZone} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-[12px] font-semibold text-ink">{city.name[locale]}</p>
                <p className="text-[10px] text-muted">{formatDay(now, locale, city.timeZone)}</p>
              </div>
              <p className="flex items-center gap-1.5 font-serif text-lg font-semibold tabular-nums text-ink">
                <span aria-hidden="true" className="text-[11px]">
                  {daytime ? "☀" : "☾"}
                </span>
                {formatTime(now, locale, city.timeZone)}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
