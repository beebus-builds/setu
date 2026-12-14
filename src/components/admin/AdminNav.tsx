"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/articles", label: "Articles" },
  { href: "/admin/comments", label: "Comments" },
  { href: "/admin/topics", label: "Topics" },
  { href: "/admin/wire", label: "Wire" },
  { href: "/admin/social", label: "Social" },
  { href: "/admin/calendar", label: "Calendar" },
  { href: "/admin/prices", label: "Prices" },
];

export default function AdminNav({
  locale,
  isAdmin,
  pendingComments,
}: {
  locale: string;
  isAdmin: boolean;
  pendingComments: number;
}) {
  const pathname = usePathname();

  const all = [
    ...links,
    ...(isAdmin ? [{ href: "/admin/users", label: "People" }] : []),
  ];

  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto pb-1" aria-label="Newsroom">
      {all.map((link) => {
        const full = `/${locale}${link.href}`;
        const active =
          link.href === "/admin" ? pathname === full : pathname.startsWith(full);
        return (
          <Link
            key={link.href}
            href={full}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition ${
              active ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-deep"
            }`}
          >
            {link.label}
            {link.href === "/admin/comments" && pendingComments > 0 && (
              <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[9px] font-bold text-white">
                {pendingComments}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
