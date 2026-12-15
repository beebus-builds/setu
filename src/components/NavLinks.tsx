"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Locale } from "@/lib/i18n";

/**
 * The section bar: one line of desks across the top of the paper, with a
 * persistent burgundy rule under the section you are reading.
 */
export default function NavLinks({
  locale,
  items,
}: {
  locale: Locale;
  items: { href: string; label: string }[];
}) {
  const pathname = usePathname() ?? `/${locale}`;

  return (
    <nav
      aria-label="Sections"
      className="no-scrollbar flex items-center gap-5 overflow-x-auto md:gap-7"
    >
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== `/${locale}` && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`nav-link shrink-0 whitespace-nowrap py-3 font-sans text-[11.5px] font-semibold uppercase tracking-[0.13em] transition-colors ${
              active ? "text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
