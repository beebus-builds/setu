import { htmlLang, type Locale } from "@/lib/i18n";

export function formatDate(date: Date | string, locale: Locale, mode: "long" | "short" = "long") {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(htmlLang[locale], {
    day: "numeric",
    month: mode === "long" ? "long" : "short",
    year: "numeric",
  }).format(value);
}

export function formatDateTime(date: Date | string, locale: Locale) {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(htmlLang[locale], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

export function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(htmlLang[locale]).format(value);
}

export function relativeTime(date: Date | string, locale: Locale) {
  const value = typeof date === "string" ? new Date(date) : date;
  const diff = value.getTime() - Date.now();
  const minutes = Math.round(diff / 60000);
  const formatter = new Intl.RelativeTimeFormat(htmlLang[locale], { numeric: "auto" });

  if (Math.abs(minutes) < 60) return formatter.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return formatter.format(hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return formatter.format(days, "day");
  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) return formatter.format(months, "month");
  return formatter.format(Math.round(days / 365), "year");
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** Article slugs are shared across editions; the locale lives in the prefix. */
export function articlePath(locale: Locale, slug: string) {
  return `/${locale}/news/${slug}`;
}

export function topicPath(locale: Locale, slug: string) {
  return `/${locale}/topics/${slug}`;
}

/**
 * Canonical origin. Explicit env wins; otherwise Vercel's production URL is
 * used. Production is configured as https://setu-news.vercel.app
 * (setu.vercel.app itself is owned by another Vercel project).
 */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");

  const vercel =
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercel) {
    const host = vercel.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${host}`;
  }

  return "http://localhost:3000";
}

export function absoluteUrl(path: string) {
  return `${siteUrl()}${path.startsWith("/") ? path : `/${path}`}`;
}
