"use client";

import { useEffect, useState } from "react";

/**
 * The sticky section bar's quiet companion. Once the nameplate has scrolled
 * away, the paper's mark re-appears at the right end of the bar and the bar
 * picks up a soft shadow (via the is-scrolled class on <html>), so the desk
 * line keeps reading as a layer above the page instead of a floating rule.
 */
export default function MiniBrand({
  brand,
  brandNative,
}: {
  brand: string;
  brandNative: string;
}) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 56;
      setScrolled((previous) => (previous === next ? previous : next));
      document.documentElement.classList.toggle("is-scrolled", next);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.documentElement.classList.remove("is-scrolled");
    };
  }, []);

  return (
    <span
      aria-hidden="true"
      className={`absolute right-0 top-0 hidden h-full items-center gap-1.5 bg-paper pl-10 transition-opacity duration-300 lg:flex ${
        scrolled ? "opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      <span className="font-serif text-[15px] font-semibold leading-none tracking-[-0.01em] text-ink">
        {brand}
      </span>
      <span lang="ne" className="font-serif text-[12px] leading-none text-accent">
        {brandNative}
      </span>
    </span>
  );
}