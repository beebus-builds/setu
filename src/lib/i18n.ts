export const locales = ["en", "ne", "de"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const localeNames: Record<Locale, string> = {
  en: "English",
  ne: "नेपाली",
  de: "Deutsch",
};

export const localeShort: Record<Locale, string> = {
  en: "EN",
  ne: "ने",
  de: "DE",
};

/** BCP-47 tags used for <html lang>, hreflang and Intl formatting. */
export const htmlLang: Record<Locale, string> = {
  en: "en-GB",
  ne: "ne-NP",
  de: "de-DE",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

/** Replace the locale segment of a pathname, keeping the rest of the URL. */
export function switchLocalePath(pathname: string, locale: Locale): string {
  const parts = pathname.split("/");
  // parts[0] is always "" for a rooted path.
  if (isLocale(parts[1])) {
    parts[1] = locale;
    return parts.join("/") || `/${locale}`;
  }
  return `/${locale}${pathname === "/" ? "" : pathname}`;
}

/** Pick the best locale from an Accept-Language header. */
export function negotiateLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) return defaultLocale;
  const ranked = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag: tag.toLowerCase(), q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);

  for (const { tag } of ranked) {
    if (tag.startsWith("ne")) return "ne";
    if (tag.startsWith("de")) return "de";
    if (tag.startsWith("en")) return "en";
  }
  return defaultLocale;
}
