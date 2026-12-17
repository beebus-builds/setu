"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

const LABELS: Record<Locale, string> = {
  en: "Dark mode",
  ne: "गाढा मोड",
  de: "Dunkelmodus",
};

function SunIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
    </svg>
  );
}

function MoonIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" strokeLinejoin="round" />
    </svg>
  );
}

/** Light/dark toggle. The no-flash init script in the root layout applies
 *  the saved/system choice before first paint; this only flips + persists.
 *  The two marks trade places with a slow turn — the sun rising as the moon
 *  sets — and the swap is instant under reduced motion. */
export default function ThemeToggle({ locale }: { locale: Locale }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("setu-theme", next ? "dark" : "light");
    } catch {
      // storage unavailable (private mode) — theme still applies this session
    }
  };

  const iconClass =
    "absolute inset-0 h-[18px] w-[18px] transition-all duration-300 ease-out motion-reduce:transition-none";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label={LABELS[locale]}
      title={LABELS[locale]}
      className="p-1 text-muted transition-colors hover:text-accent active:scale-90"
    >
      <span className="relative block h-[18px] w-[18px]">
        <SunIcon
          className={`${iconClass} ${
            dark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-50 opacity-0"
          }`}
        />
        <MoonIcon
          className={`${iconClass} ${
            dark ? "rotate-90 scale-50 opacity-0" : "rotate-0 scale-100 opacity-100"
          }`}
        />
      </span>
    </button>
  );
}