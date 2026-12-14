"use client";

import { useState } from "react";
import NepaliDate from "nepali-date-converter";
import { htmlLang, type Locale } from "@/lib/i18n";

type Labels = {
  title: string;
  ad: string;
  bs: string;
  invalid: string;
  note: string;
};

function bsLabel(value: NepaliDate, locale: Locale) {
  return value.format("ddd DD, MMMM YYYY", locale === "ne" ? "np" : "en");
}

function adLabel(value: Date, locale: Locale) {
  return new Intl.DateTimeFormat(htmlLang[locale], {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(value);
}

function parseBs(value: string) {
  const match = value.trim().match(/^(\d{4})[-/ ](\d{1,2})[-/ ](\d{1,2})$/);
  if (!match) return null;
  const [, year, month, day] = match;
  try {
    const parsed = new NepaliDate(Number(year), Number(month) - 1, Number(day));
    // The library rolls invalid days into the next month; reject those.
    if (
      parsed.getYear() !== Number(year) ||
      parsed.getMonth() !== Number(month) - 1 ||
      parsed.getDate() !== Number(day)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default function BsDateConverter({
  locale,
  labels,
  todayAd,
  todayBs,
  initialResult,
}: {
  locale: Locale;
  labels: Labels;
  todayAd: string;
  todayBs: string;
  initialResult: string;
}) {
  const [mode, setMode] = useState<"ad" | "bs">("ad");
  const [ad, setAd] = useState(todayAd);
  const [bs, setBs] = useState(todayBs);
  const [result, setResult] = useState(initialResult);
  const [error, setError] = useState(false);

  const fromAd = (value: string) => {
    setAd(value);
    if (!value) return;
    try {
      const parsed = new NepaliDate(new Date(`${value}T12:00:00`));
      setResult(bsLabel(parsed, locale));
      setError(false);
    } catch {
      setError(true);
    }
  };

  const fromBs = (value: string) => {
    setBs(value);
    const parsed = parseBs(value);
    if (!parsed) {
      setError(true);
      return;
    }
    try {
      setResult(adLabel(parsed.toJsDate(), locale));
      setError(false);
    } catch {
      setError(true);
    }
  };

  const switchMode = (next: "ad" | "bs") => {
    setMode(next);
    setError(false);
    if (next === "ad") {
      fromAd(ad);
    } else {
      fromBs(bs);
    }
  };

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
        {labels.title}
      </p>

      <div className="mt-2.5 flex gap-1 rounded-full border border-line bg-paper-deep/40 p-0.5">
        {(["ad", "bs"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => switchMode(option)}
            aria-pressed={mode === option}
            className={`flex-1 rounded-full px-2 py-1 text-[10.5px] font-semibold transition ${
              mode === option ? "bg-ink text-paper" : "text-ink-soft hover:text-accent"
            }`}
          >
            {option === "ad" ? labels.ad : labels.bs}
          </button>
        ))}
      </div>

      <label className="mt-3 block text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted">
        {mode === "ad" ? labels.ad : labels.bs}
        {mode === "ad" ? (
          <input
            type="date"
            value={ad}
            onChange={(event) => fromAd(event.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[13px] font-medium tabular-nums text-ink outline-none focus:border-accent"
          />
        ) : (
          <input
            type="text"
            inputMode="numeric"
            value={bs}
            placeholder="2083-08-28"
            onChange={(event) => fromBs(event.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[13px] font-medium tabular-nums text-ink outline-none focus:border-accent"
          />
        )}
      </label>

      <div className="mt-2.5 rounded-lg bg-paper-deep/50 px-3 py-2">
        <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-muted">
          {mode === "ad" ? labels.bs : labels.ad}
        </p>
        <p className="mt-0.5 font-serif text-[15px] font-semibold leading-snug text-ink">
          {error ? labels.invalid : result}
        </p>
      </div>

      <p className="mt-2 text-[9.5px] leading-relaxed text-muted">{labels.note}</p>
    </div>
  );
}
