"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Locale, locales, localeNames, localeShort, switchLocalePath } from "@/lib/i18n";
import { GlobeIcon } from "@/components/icons";

export default function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname() || "/";

  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold tracking-[0.12em] text-ink-soft transition hover:border-accent hover:text-accent">
        <GlobeIcon className="h-3.5 w-3.5" />
        {localeShort[locale]}
        <span className="sr-only">{localeNames[locale]}</span>
      </summary>
      <div className="absolute right-0 top-full z-50 mt-2 w-44 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-xl shadow-black/5">
        <p className="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          {locale === "de" ? "Ausgabe" : locale === "ne" ? "संस्करण" : "Edition"}
        </p>
        {locales.map((option) => {
          const active = option === locale;
          return (
            <Link
              key={option}
              href={switchLocalePath(pathname, option)}
              hrefLang={option}
              aria-current={active ? "true" : undefined}
              className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                active
                  ? "bg-paper-deep font-semibold text-ink"
                  : "text-ink-soft hover:bg-paper-deep/70 hover:text-ink"
              }`}
            >
              <span>{localeNames[option]}</span>
              <span className="text-[10px] uppercase tracking-widest text-muted">
                {localeShort[option]}
              </span>
            </Link>
          );
        })}
      </div>
    </details>
  );
}
