"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";

const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * Back-to-top, wearing the page's own progress: a thin ring around the mark
 * fills as the reader descends, and the button settles in once the nameplate
 * is well behind them.
 */
export default function BackToTop({ locale }: { locale: Locale }) {
  const [state, setState] = useState({ visible: false, progress: 0 });

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
      const visible = window.scrollY > 480;
      setState((previous) =>
        previous.visible === visible && Math.abs(previous.progress - progress) < 0.005
          ? previous
          : { visible, progress },
      );
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const label =
    locale === "ne" ? "माथि जानुहोस्" : locale === "de" ? "Nach oben" : "Back to top";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-hidden={!state.visible}
      tabIndex={state.visible ? 0 : -1}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }}
      className={`no-print fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink transition-all duration-300 hover:text-accent ${
        state.visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r={RADIUS} fill="none" stroke="var(--color-line)" strokeWidth="1.5" />
        <circle
          cx="24"
          cy="24"
          r={RADIUS}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - state.progress)}
        />
      </svg>
      <span aria-hidden="true" className="text-lg font-semibold">
        ↑
      </span>
      <span className="sr-only">{label}</span>
    </button>
  );
}