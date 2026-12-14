"use client";

import { useEffect, useState } from "react";
import { htmlLang, type Locale } from "@/lib/i18n";

type Labels = {
  title: string;
  kathmandu: string;
  berlin: string;
  good: string;
  late: string;
  note: string;
};

function formatTime(date: Date, locale: Locale, timeZone: string) {
  return new Intl.DateTimeFormat(htmlLang[locale], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(date);
}

function hourIn(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hour12: false,
    timeZone,
  }).formatToParts(date);
  return Number(parts.find((part) => part.type === "hour")?.value ?? 0) % 24;
}

function offsetLabel(date: Date) {
  const kathmandu = new Date(date.toLocaleString("en-US", { timeZone: "Asia/Kathmandu" }));
  const berlin = new Date(date.toLocaleString("en-US", { timeZone: "Europe/Berlin" }));
  const minutes = Math.round((kathmandu.getTime() - berlin.getTime()) / 60000);
  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  return `${hours} h${rest ? ` ${rest} min` : ""}`;
}

/**
 * A live clock for the two newsrooms, plus a simple "is it a decent hour to
 * call home?" hint. The initial render is blank to avoid hydration mismatch.
 */
export default function TimeBridge({ locale, labels }: { locale: Locale; labels: Labels }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const kathmanduHour = now ? hourIn(now, "Asia/Kathmandu") : 12;
  const goodTime = kathmanduHour >= 7 && kathmanduHour < 22;

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
        {labels.title}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">{labels.kathmandu}</p>
          <p className="mt-0.5 font-serif text-2xl font-semibold tabular-nums text-ink">
            {now ? formatTime(now, locale, "Asia/Kathmandu") : "—:—"}
          </p>
          <p className="text-[10px] text-muted">NPT · UTC+5:45</p>
        </div>
        <div>
          <p className="text-[10.5px] uppercase tracking-[0.12em] text-muted">{labels.berlin}</p>
          <p className="mt-0.5 font-serif text-2xl font-semibold tabular-nums text-ink">
            {now ? formatTime(now, locale, "Europe/Berlin") : "—:—"}
          </p>
          <p className="text-[10px] text-muted">{now ? offsetLabel(now) : "CET / CEST"}</p>
        </div>
      </div>

      <p
        className={`mt-3 rounded-lg px-2.5 py-2 text-[11.5px] font-medium ${
          goodTime ? "bg-jade/10 text-jade" : "bg-paper-deep text-muted"
        }`}
      >
        {goodTime ? labels.good : labels.late}
      </p>
      <p className="mt-2 text-[10.5px] leading-relaxed text-muted">{labels.note}</p>
    </div>
  );
}
