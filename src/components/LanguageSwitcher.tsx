"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Locale, locales, localeNames, localeShort, switchLocalePath } from "@/lib/i18n";

export default function LanguageSwitcher({ locale }: { locale: Locale }) {
  const pathname = usePathname() || "/";

  return (
    <details className="group relative">
      <summary className="cursor-pointer list-none font-sans text-[10.5px] uppercase tracking-[0.13em] text-muted transition hover:text-accent">
        {localeShort[locale]}
        <span className="sr-only">{localeNames[locale]}</span>
        <span aria-hidden="true" className="ml-1">
          ▾
        </span>
      </summary>
      <div className="menu-pop absolute right-0 top-full z-50 mt-2 w-44 border border-line bg-surface py-1">
        <p className="px-3 pb-1 pt-1.5 font-sans text-[10px] uppercase tracking-[0.14em] text-muted">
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
              className={`flex items-center justify-between px-3 py-2 text-[13px] transition ${
                active ? "font-semibold text-ink" : "text-ink-soft hover:text-accent"
              }`}
            >
              <span>{localeNames[option]}</span>
              <span className="font-sans text-[10px] uppercase tracking-[0.12em] text-muted">
                {localeShort[option]}
              </span>
            </Link>
          );
        })}
      </div>
    </details>
  );
}
