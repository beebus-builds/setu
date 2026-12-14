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

const cityNames: Record<string, Record<Locale, string>> = {
  Kathmandu: { en: "Kathmandu", ne: "काठमाडौं", de: "Kathmandu" },
  Berlin: { en: "Berlin", ne: "बर्लिन", de: "Berlin" },
  Pokhara: { en: "Pokhara", ne: "पोखरा", de: "Pokhara" },
  Frankfurt: { en: "Frankfurt", ne: "फ्रान्कफर्ट", de: "Frankfurt" },
  London: { en: "London", ne: "लन्डन", de: "London" },
  Dubai: { en: "Dubai", ne: "दुबई", de: "Dubai" },
  Sydney: { en: "Sydney", ne: "सिड्नी", de: "Sydney" },
  "New York": { en: "New York", ne: "न्यु योर्क", de: "New York" },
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
  const [selected, setSelected] = useState(initial?.[0]?.city ?? "Kathmandu");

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

  const cityName = (city: string) => cityNames[city]?.[locale] ?? city;
  const activeCity = weather?.find((city) => city.city === selected) ?? weather?.[0];

  return (
    <section className="rounded-xl border border-line bg-surface p-4" aria-label={labels.title}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
          {labels.title}
        </p>
        <p className="flex items-center gap-1 text-[9px] text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-jade motion-safe:animate-pulse" aria-hidden="true" />
          {timeLabel ? `${labels.updated} ${timeLabel}` : labels.updated}
        </p>
      </div>

      {weather && weather.length > 0 ? (
        <>
          <div className="mt-3 flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label={labels.title}>
            {weather.map((city) => {
              const active = activeCity?.city === city.city;
              return (
                <button
                  key={city.city}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelected(city.city)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[10.5px] font-medium transition ${
                    active
                      ? "border-ink bg-ink text-paper"
                      : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent"
                  }`}
                >
                  {cityName(city.city)}
                </button>
              );
            })}
          </div>

          {activeCity && (
            <div className="mt-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[12.5px] font-semibold text-ink">{cityName(activeCity.city)}</p>
                  <p className="text-[10.5px] text-muted">
                    {weatherLabel(activeCity.code, locale)} · {labels.humidity} {activeCity.humidity}% ·{" "}
                    {labels.wind} {activeCity.wind} km/h
                  </p>
                </div>
                <p className="flex items-center gap-2 font-serif text-3xl font-semibold tabular-nums text-ink">
                  <span className="text-2xl" aria-hidden="true">
                    {weatherIcon[weatherKind(activeCity.code)]}
                  </span>
                  {activeCity.temperature}°
                </p>
              </div>

              <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
                {labels.forecast}
              </p>
              <ul className="mt-1 grid grid-cols-7 gap-0.5 text-center">
                {activeCity.days.map((day) => (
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
          )}
        </>
      ) : (
        <p className="mt-2 text-[11.5px] text-muted">{labels.unavailable}</p>
      )}
    </section>
  );
}
