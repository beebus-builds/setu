"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

export default function BackToTop({ locale }: { locale: Locale }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  const label =
    locale === "ne" ? "माथि जानुहोस्" : locale === "de" ? "Nach oben" : "Back to top";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }}
      className="fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-lg font-semibold text-ink shadow-lg shadow-black/10 transition hover:border-accent hover:text-accent"
    >
      <span aria-hidden="true">↑</span>
      <span className="sr-only">{label}</span>
    </button>
  );
}
