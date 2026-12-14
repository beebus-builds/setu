"use client";

import { useEffect, useMemo, useState } from "react";
import { htmlLang, type Locale } from "@/lib/i18n";
import type { PriceSnapshot, PriceView } from "@/lib/price-view";

type Labels = {
  live: string;
  trend: string;
  autoUpdate: string;
  converter: string;
  amount: string;
  swap: string;
  conversionNote: string;
  fx: string;
};

function formatValue(value: number, currency: string, locale: Locale) {
  const abs = Math.abs(value);
  const digits = abs >= 10000 ? 0 : abs >= 100 ? 2 : abs >= 1 ? 2 : 4;
  const formatted = new Intl.NumberFormat(
    locale === "ne" ? "ne-NP" : locale === "de" ? "de-DE" : "en-GB",
    { minimumFractionDigits: digits, maximumFractionDigits: digits },
  ).format(value);
  return `${formatted} ${currency}`;
}

function dateLabel(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(htmlLang[locale], {
    day: "2-digit",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00.000Z`));
}

function TrendChart({ item, locale }: { item: PriceView; locale: Locale }) {
  const values = item.history.map((point) => point.value);
  if (values.length < 2) {
    return (
      <p className="py-10 text-center text-[11.5px] text-muted">
        {locale === "ne" ? "थप अभिलेख आवश्यक छ।" : locale === "de" ? "Noch zu wenig Verlauf." : "Not enough history yet."}
      </p>
    );
  }

  const width = 640;
  const height = 190;
  const padX = 10;
  const padY = 18;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => {
    const x = padX + (index / (values.length - 1)) * (width - padX * 2);
    const y = height - padY - ((value - min) / span) * (height - padY * 2);
    return { x, y, value, date: item.history[index].date };
  });
  const line = points.map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const area = `${padX},${height - padY} ${line} ${width - padX},${height - padY}`;
  const rising = values[values.length - 1] >= values[0];
  const stroke = rising ? "#0f6b52" : "#b3202a";
  const gradientId = `price-gradient-${item.metric}`;

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full sm:h-52"
        role="img"
        aria-label={`${item.label} ${values.length} readings`}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="#e6ded4" strokeWidth="1" />
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#e6ded4" strokeWidth="1" />
        <polyline points={area} fill={`url(#${gradientId})`} stroke="none" />
        <polyline
          points={line}
          fill="none"
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((point, index) => (
          <circle
            key={`${point.date}-${index}`}
            cx={point.x}
            cy={point.y}
            r={index === points.length - 1 ? 3.2 : 1.5}
            fill={stroke}
          >
            <title>{`${dateLabel(point.date, locale)} · ${formatValue(point.value, item.currency, locale)}`}</title>
          </circle>
        ))}
        <text x={padX} y={12} fill="#6d625a" fontSize="9">
          {formatValue(max, item.currency, locale)}
        </text>
        <text x={padX} y={height - 4} fill="#6d625a" fontSize="9">
          {formatValue(min, item.currency, locale)}
        </text>
      </svg>
      <div className="flex items-center justify-between text-[10px] text-muted">
        <span>{dateLabel(item.history[0].date, locale)}</span>
        <span>{dateLabel(item.history[item.history.length - 1].date, locale)}</span>
      </div>
    </div>
  );
}

export default function PriceLiveBoard({
  initial,
  locale,
  labels,
  benchmarks,
}: {
  initial: PriceSnapshot;
  locale: Locale;
  labels: Labels;
  benchmarks: string[];
}) {
  const [snapshot, setSnapshot] = useState(initial);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [selected, setSelected] = useState(benchmarks[0] ?? initial.series[0]?.metric ?? "");
  const [amount, setAmount] = useState("100");
  const [direction, setDirection] = useState<"eur-npr" | "npr-eur">("eur-npr");

  useEffect(() => {
    setUpdatedAt(new Date(initial.updatedAt));

    let cancelled = false;
    const refresh = async () => {
      try {
        const response = await fetch(`/api/prices/live?locale=${locale}`, { cache: "no-store" });
        if (!response.ok) return;
        const data = (await response.json()) as PriceSnapshot & { ok: boolean };
        if (!cancelled && data.ok && data.series) {
          setSnapshot(data);
          setUpdatedAt(new Date(data.updatedAt));
        }
      } catch {
        // Keep the last good snapshot; the next tick tries again.
      }
    };

    const timer = window.setInterval(refresh, 60_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [initial.updatedAt, locale]);

  const series = snapshot.series;
  const chartItems = benchmarks
    .map((metric) => series.find((item) => item.metric === metric))
    .filter((item): item is PriceView => Boolean(item));
  const active = series.find((item) => item.metric === selected) ?? chartItems[0] ?? series[0];

  const rate = useMemo(() => series.find((item) => item.metric === "eur-npr")?.value ?? 0, [series]);
  const numeric = Number.parseFloat(amount.replace(",", "."));
  const converted =
    Number.isFinite(numeric) && rate > 0
      ? direction === "eur-npr"
        ? numeric * rate
        : numeric / rate
      : null;

  const timeLabel = updatedAt
    ? new Intl.DateTimeFormat(htmlLang[locale], {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "UTC",
      }).format(updatedAt)
    : null;

  return (
    <div className="mt-6 space-y-3">
      <section className="overflow-hidden rounded-2xl bg-ink text-paper" aria-label={labels.live}>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-2.5 text-[9.5px] uppercase tracking-[0.16em] text-paper/50">
          <span className="flex items-center gap-1.5 font-semibold text-paper/80">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9adbcf] motion-safe:animate-pulse" aria-hidden="true" />
            {labels.live}
          </span>
          <span>
            {labels.autoUpdate}
            {timeLabel ? ` · ${timeLabel}` : ""}
          </span>
        </div>
        <div className="no-scrollbar flex snap-x gap-6 overflow-x-auto px-4 py-3">
          {series.slice(0, 14).map((item) => (
            <div key={item.metric} className="min-w-[6.5rem] shrink-0 snap-start">
              <p className="truncate text-[10px] text-paper/55">{item.label}</p>
              <p className="mt-0.5 whitespace-nowrap font-serif text-[15px] font-semibold tabular-nums">
                {formatValue(item.value, item.currency, locale)}
              </p>
              <p
                className={`text-[9.5px] font-semibold tabular-nums ${
                  item.change >= 0 ? "text-[#9adbcf]" : "text-[#f0a6a6]"
                }`}
              >
                {item.change >= 0 ? "▲" : "▼"} {Math.abs(item.changePercent).toFixed(2)}%
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-[1fr_19rem]">
        <section className="rounded-xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
              {labels.trend}
            </p>
            <div className="flex flex-wrap gap-1">
              {chartItems.map((item) => (
                <button
                  key={item.metric}
                  type="button"
                  onClick={() => setSelected(item.metric)}
                  className={`inline-flex min-h-9 items-center rounded-full border px-3 py-1 text-[10.5px] font-medium transition active:scale-[.97] ${
                    active?.metric === item.metric
                      ? "border-ink bg-ink text-paper"
                      : "border-line bg-surface text-ink-soft hover:border-accent hover:text-accent"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          {active && (
            <>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="font-serif text-3xl font-semibold tabular-nums text-ink">
                  {formatValue(active.value, active.currency, locale)}
                </p>
                <p
                  className={`text-[12px] font-semibold tabular-nums ${
                    active.change >= 0 ? "text-jade" : "text-accent"
                  }`}
                >
                  {active.change >= 0 ? "+" : ""}
                  {formatValue(Math.abs(active.change), active.currency, locale).replace(
                    ` ${active.currency}`,
                    "",
                  )}{" "}
                  ({active.changePercent >= 0 ? "+" : ""}
                  {active.changePercent.toFixed(2)}%)
                </p>
                <p className="text-[10.5px] text-muted">
                  {active.label} · {active.unit}
                </p>
              </div>
              <TrendChart item={active} locale={locale} />
            </>
          )}
        </section>

        <section className="rounded-xl border border-line bg-surface p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
            {labels.converter}
          </p>
          <p className="mt-1 text-[10.5px] text-muted">{labels.conversionNote}</p>
          <label className="mt-3 block text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            {labels.amount}
            <input
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-[15px] font-medium tabular-nums text-ink outline-none focus:border-accent"
            />
          </label>
          <div className="mt-2 flex items-center justify-between rounded-lg bg-paper-deep/50 px-3 py-2 text-[11px] text-ink-soft">
            <span>{direction === "eur-npr" ? "EUR → NPR" : "NPR → EUR"}</span>
            <button
              type="button"
              onClick={() => setDirection((value) => (value === "eur-npr" ? "npr-eur" : "eur-npr"))}
              className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface px-3 py-1 text-[10px] font-medium text-accent transition hover:border-accent active:scale-[.97]"
            >
              ⇄ {labels.swap}
            </button>
          </div>
          <p className="mt-3 font-serif text-2xl font-semibold tabular-nums text-ink">
            {converted !== null
              ? direction === "eur-npr"
                ? formatValue(converted, "NPR", locale)
                : formatValue(converted, "EUR", locale)
              : "—"}
          </p>
          {rate > 0 && (
            <p className="mt-1 text-[10px] tabular-nums text-muted">
              1 EUR = {formatValue(rate, "NPR", locale)}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
