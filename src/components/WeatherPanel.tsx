"use client";

import { useEffect, useState } from "react";
import { htmlLang, type Locale } from "@/lib/i18n";
import { weatherIcon, weatherLabel, weatherKind, type Weather } from "@/lib/weather";

type Labels = {
  title: string;
  unavailable: string;
  humidity: string;
  wind: string;
  forecast: string;
  updated: string;
};

export default function WeatherPanel({
  initial,
  locale,
  labels,
}: {
  initial: Weather[] | null;
  locale: Locale;
  labels: Labels;
}) {
  const [weather, setWeather] = useState<Weather[] | null>(initial);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  useEffect(() => {
    setUpdatedAt(new Date());

    let cancelled = false;
    const refresh = async () => {
      try {
        const response = await fetch("/api/weather", { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as { weather: Weather[] | null };
        if (!cancelled && data.weather) {
          setWeather(data.weather);
          setUpdatedAt(new Date());
        }
      } catch {
        // Keep the last good reading; the server also has its own fallback.
      }
    };

    const timer = window.setInterval(refresh, 10 * 60 * 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const timeLabel = updatedAt
    ? new Intl.DateTimeFormat(htmlLang[locale], {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }).format(updatedAt)
    : null;

  const dayName = (date: string) =>
    new Intl.DateTimeFormat(htmlLang[locale], {
      weekday: "short",
      timeZone: "UTC",
    }).format(new Date(`${date}T00:00:00.000Z`));

  return (
    <section className="rounded-xl border border-line bg-surface p-4" aria-label={labels.title}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
          {labels.title}
        </p>
        <p className="flex items-center gap-1 text-[9px] text-muted">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-jade" aria-hidden="true" />
          {timeLabel ? `${labels.updated} ${timeLabel}` : labels.updated}
        </p>
      </div>

      {weather ? (
        <div className="mt-3 space-y-4">
          {weather.map((city) => (
            <div key={city.city}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-semibold text-ink">{city.city}</p>
                  <p className="text-[10.5px] text-muted">
                    {weatherLabel(city.code, locale)} · {labels.humidity} {city.humidity}% ·{" "}
                    {labels.wind} {city.wind} km/h
                  </p>
                </div>
                <p className="flex items-center gap-2 font-serif text-3xl font-semibold tabular-nums text-ink">
                  <span className="text-2xl" aria-hidden="true">
                    {weatherIcon[weatherKind(city.code)]}
                  </span>
                  {city.temperature}°
                </p>
              </div>

              <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                {labels.forecast}
              </p>
              <ul className="mt-1 grid grid-cols-7 gap-0.5 text-center">
                {city.days.map((day) => (
                  <li
                    key={day.date}
                    className="rounded-md bg-paper-deep/40 px-0.5 py-1"
                    title={`${weatherLabel(day.code, locale)} · ${day.min}°–${day.max}°`}
                  >
                    <p className="text-[9px] text-muted">{dayName(day.date)}</p>
                    <p className="text-[13px] leading-tight" aria-hidden="true">
                      {weatherIcon[weatherKind(day.code)]}
                    </p>
                    <p className="text-[9.5px] font-medium tabular-nums text-ink">{day.max}°</p>
                    <p className="text-[8.5px] tabular-nums text-muted">{day.min}°</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-[11.5px] text-muted">{labels.unavailable}</p>
      )}
    </section>
  );
}
