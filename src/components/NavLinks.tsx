"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";

/** Desktop primary nav with a persistent “you are here” underline. */
export default function NavLinks({
  locale,
  items,
}: {
  locale: Locale;
  items: { href: string; label: string }[];
}) {
  const pathname = usePathname() ?? `/${locale}`;
  const home = `/${locale}`;

  return (
    <nav className="mx-auto hidden items-center gap-7 lg:flex" aria-label="Main">
      {items.map((item) => {
        const active =
          item.href === home
            ? pathname === home
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`nav-link font-sans text-[12px] font-extrabold uppercase tracking-[0.16em] transition hover:text-accent ${
              active ? "text-ink" : "text-ink-soft"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
