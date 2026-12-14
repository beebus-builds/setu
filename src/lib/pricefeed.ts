import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

/**
 * Global price feed → PricePoint rows (same table the newsroom uses for
 * manual Nepal/Germany fuel readings, so history/change/sparklines just work).
 *
 * Sources (no API key needed, verified live):
 *  - FX: Frankfurter v2 (ECB reference rates, incl. NPR/INR) — latest + history.
 *    Fallback: open.er-api.com latest snapshot (all currencies, incl. NPR).
 *  - Commodities / crypto / indices: Yahoo Finance chart API (daily closes).
 *    GC=F gold, SI=F silver, HG=F copper, CL=F WTI, BZ=F Brent, NG=F natgas,
 *    BTC-USD, ETH-USD, ^GSPC ^IXIC ^DJI ^GDAXI ^FTSE ^N225 ^HSI ^NSEI.
 */

type PointInput = {
  metric: string;
  label: string;
  unit: string;
  value: number;
  currency: string;
  region: string;
  source: string;
  recordedAt: Date;
};

export const AUTO_METRICS = [
  "eur-usd", "gbp-usd", "usd-jpy", "usd-chf", "usd-inr", "usd-cny", "usd-npr", "eur-npr", "gbp-npr",
  "gold-usd", "silver-usd", "brent-usd", "wti-usd", "natgas-usd", "copper-usd", "btc-usd", "eth-usd",
  "sp500", "nasdaq", "dow", "dax", "ftse", "nikkei", "hang-seng", "nifty",
] as const;

const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" };

async function fetchJson<T>(url: string, timeoutMs = 20000): Promise<T> {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return (await res.json()) as T;
}

/* ---------------------------------- FX ---------------------------------- */

type FrankfurterRow = { date: string; base: string; quote: string; rate: number };

const FX_QUOTES = ["EUR", "GBP", "JPY", "CHF", "INR", "CNY", "NPR"] as const;

function fxPoints(ratesByDate: Map<string, Record<string, number>>, source: string): PointInput[] {
  const points: PointInput[] = [];
  const push = (date: string, metric: string, label: string, unit: string, value: number, currency: string) => {
    if (!Number.isFinite(value) || value <= 0) return;
    points.push({
      metric, label, unit, value, currency,
      region: "INTL", source,
      recordedAt: new Date(`${date}T16:00:00.000Z`),
    });
  };

  for (const [date, r] of ratesByDate) {
    const usd = (q: string) => r[q];
    if (usd("EUR")) push(date, "eur-usd", "Euro / US dollar", "1 EUR", 1 / usd("EUR"), "USD");
    if (usd("GBP")) push(date, "gbp-usd", "British pound / US dollar", "1 GBP", 1 / usd("GBP"), "USD");
    if (usd("JPY")) push(date, "usd-jpy", "US dollar / Japanese yen", "1 USD", usd("JPY"), "JPY");
    if (usd("CHF")) push(date, "usd-chf", "US dollar / Swiss franc", "1 USD", usd("CHF"), "CHF");
    if (usd("INR")) push(date, "usd-inr", "US dollar / Indian rupee", "1 USD", usd("INR"), "INR");
    if (usd("CNY")) push(date, "usd-cny", "US dollar / Chinese yuan", "1 USD", usd("CNY"), "CNY");
    if (usd("NPR")) push(date, "usd-npr", "US dollar / Nepali rupee", "1 USD", usd("NPR"), "NPR");
    if (usd("NPR") && usd("EUR")) push(date, "eur-npr", "Euro → Nepali rupee", "1 EUR", usd("NPR") / usd("EUR"), "NPR");
    if (usd("NPR") && usd("GBP")) push(date, "gbp-npr", "British pound → Nepali rupee", "1 GBP", usd("NPR") / usd("GBP"), "NPR");
  }
  return points;
}

async function syncFx(historyDays: number): Promise<PointInput[]> {
  const to = new Date();
  const from = new Date(to.getTime() - historyDays * 24 * 60 * 60 * 1000);
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  try {
    const rows = await fetchJson<FrankfurterRow[]>(
      `https://api.frankfurter.dev/v2/rates?base=USD&quotes=${FX_QUOTES.join(",")}&from=${iso(from)}&to=${iso(to)}`,
    );
    const byDate = new Map<string, Record<string, number>>();
    for (const row of rows) {
      const day = byDate.get(row.date) ?? {};
      day[row.quote] = row.rate;
      byDate.set(row.date, day);
    }
    if (byDate.size > 0) return fxPoints(byDate, "ECB via Frankfurter");
  } catch {
    // fall through to the snapshot fallback
  }

  const snap = await fetchJson<{ rates: Record<string, number>; time_last_update_utc?: string }>(
    "https://open.er-api.com/v6/latest/USD",
  );
  const date = (snap.time_last_update_utc ? new Date(snap.time_last_update_utc) : new Date()).toISOString().slice(0, 10);
  return fxPoints(new Map([[date, snap.rates]]), "ExchangeRate-API (open)");
}

/* ------------------------- Yahoo: markets/crypto ------------------------ */

type YahooDef = {
  metric: string;
  symbol: string;
  label: string;
  unit: string;
  currency: string;
};

const YAHOO: YahooDef[] = [
  { metric: "gold-usd", symbol: "GC=F", label: "Gold (spot futures)", unit: "troy ounce", currency: "USD" },
  { metric: "silver-usd", symbol: "SI=F", label: "Silver (futures)", unit: "troy ounce", currency: "USD" },
  { metric: "brent-usd", symbol: "BZ=F", label: "Brent crude oil", unit: "barrel", currency: "USD" },
  { metric: "wti-usd", symbol: "CL=F", label: "WTI crude oil", unit: "barrel", currency: "USD" },
  { metric: "natgas-usd", symbol: "NG=F", label: "Natural gas (Henry Hub)", unit: "million Btu", currency: "USD" },
  { metric: "copper-usd", symbol: "HG=F", label: "Copper (futures)", unit: "pound", currency: "USD" },
  { metric: "btc-usd", symbol: "BTC-USD", label: "Bitcoin", unit: "1 BTC", currency: "USD" },
  { metric: "eth-usd", symbol: "ETH-USD", label: "Ethereum", unit: "1 ETH", currency: "USD" },
  { metric: "sp500", symbol: "^GSPC", label: "S&P 500 (US)", unit: "index point", currency: "USD" },
  { metric: "nasdaq", symbol: "^IXIC", label: "Nasdaq Composite (US)", unit: "index point", currency: "USD" },
  { metric: "dow", symbol: "^DJI", label: "Dow Jones (US)", unit: "index point", currency: "USD" },
  { metric: "dax", symbol: "^GDAXI", label: "DAX (Germany)", unit: "index point", currency: "EUR" },
  { metric: "ftse", symbol: "^FTSE", label: "FTSE 100 (UK)", unit: "index point", currency: "GBP" },
  { metric: "nikkei", symbol: "^N225", label: "Nikkei 225 (Japan)", unit: "index point", currency: "JPY" },
  { metric: "hang-seng", symbol: "^HSI", label: "Hang Seng (Hong Kong)", unit: "index point", currency: "HKD" },
  { metric: "nifty", symbol: "^NSEI", label: "NIFTY 50 (India)", unit: "index point", currency: "INR" },
];

type YahooChart = {
  chart?: {
    result?: Array<{
      timestamp?: number[];
      indicators?: { quote?: Array<{ close?: Array<number | null> }> };
    } | null> | null;
    error?: unknown;
  };
};

async function syncYahoo(historyDays: number): Promise<PointInput[]> {
  const range = historyDays > 7 ? "1mo" : "5d";
  const points: PointInput[] = [];

  for (const def of YAHOO) {
    try {
      const data = await fetchJson<YahooChart>(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(def.symbol)}?range=${range}&interval=1d`,
      );
      const result = data.chart?.result?.[0];
      const timestamps = result?.timestamp ?? [];
      const closes = result?.indicators?.quote?.[0]?.close ?? [];
      timestamps.forEach((ts, i) => {
        const close = closes[i];
        if (close == null || !Number.isFinite(close) || close <= 0) return;
        points.push({
          metric: def.metric,
          label: def.label,
          unit: def.unit,
          value: close,
          currency: def.currency,
          region: "INTL",
          source: "Yahoo Finance",
          recordedAt: new Date(ts * 1000),
        });
      });
    } catch {
      // one symbol failing must not kill the whole sync
    }
  }
  return points;
}

/* --------------------------------- sync --------------------------------- */

export type SyncResult = {
  inserted: number;
  fxPoints: number;
  marketPoints: number;
  durationMs: number;
  errors: string[];
};

export async function syncGlobalPrices({ historyDays = 7 }: { historyDays?: number } = {}): Promise<SyncResult> {
  const started = Date.now();
  const errors: string[] = [];

  const [fx, markets] = await Promise.all([
    syncFx(historyDays).catch((error: unknown) => {
      errors.push(`fx: ${error instanceof Error ? error.message : "failed"}`);
      return [] as PointInput[];
    }),
    syncYahoo(historyDays).catch((error: unknown) => {
      errors.push(`markets: ${error instanceof Error ? error.message : "failed"}`);
      return [] as PointInput[];
    }),
  ]);

  const all = [...fx, ...markets];
  let inserted = 0;
  for (let i = 0; i < all.length; i += 500) {
    const batch = await db.pricePoint.createMany({
      data: all.slice(i, i + 500),
      skipDuplicates: true,
    });
    inserted += batch.count;
  }

  return {
    inserted,
    fxPoints: fx.length,
    marketPoints: markets.length,
    durationMs: Date.now() - started,
    errors,
  };
}

/**
 * Called by the public prices page and the JSON ticker. Cached for five minutes
 * so visitors see fresh ECB/Yahoo figures without paying upstream latency on
 * every request — no paid cron plan is required for the page to stay live.
 */
const cachedSync = unstable_cache(
  async () => {
    const result = await syncGlobalPrices({ historyDays: 30 });
    if (result.errors.length > 0 && result.fxPoints === 0 && result.marketPoints === 0) {
      throw new Error(result.errors.join("; "));
    }
    return result;
  },
  ["setu-live-prices-v1"],
  { revalidate: 300, tags: ["setu-prices"] },
);

export async function ensureLivePrices(): Promise<SyncResult | null> {
  try {
    return await cachedSync();
  } catch {
    return null;
  }
}
