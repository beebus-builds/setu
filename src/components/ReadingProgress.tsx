"use client";

import { useEffect, useState } from "react";

/**
 * Reading progress for a story page: a thin burgundy rule across the very top
 * of the viewport that tracks how far through the article the reader is. It
 * sits above the sticky section bar, like a progress line on the paper's own
 * masthead rule. Scroll-linked only — no animation of its own, so it stays
 * honest under prefers-reduced-motion.
 */
export default function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const target = document.querySelector("[data-reading-progress]");
    if (!target) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = target.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      const next =
        scrollable > 0
          ? Math.min(1, Math.max(0, -rect.top / scrollable))
          : rect.bottom <= 0
            ? 1
            : 0;
      setProgress(next);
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

  return (
    <div
      className="no-print pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]"
      aria-hidden="true"
    >
      <div
        className="h-full origin-left bg-accent"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}