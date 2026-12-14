import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser, roleRank } from "@/lib/auth";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import AdminNav from "@/components/admin/AdminNav";

export const metadata: Metadata = {
  title: "Newsroom",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/admin`)}`);
  if (roleRank[user.role] < roleRank.EDITOR) redirect(`/${locale}`);

  const pendingComments = await db.comment.count({ where: { status: "PENDING" } });

  return (
    <div className="min-h-[80vh] bg-paper-deep/40">
      <div className="border-b border-line bg-paper">
        <div className="wrap py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                Setu · Newsroom
              </p>
              <h1 className="mt-1 font-serif text-2xl font-semibold text-ink">
                Editorial desk
              </h1>
            </div>
            <div className="flex items-center gap-3 text-[11.5px] text-muted">
              <span>
                {user.name} · <span className="uppercase tracking-wider">{user.role}</span>
              </span>
              <Link
                href={`/${locale}`}
                className="rounded-full border border-line bg-surface px-3 py-1.5 font-medium text-ink-soft transition hover:border-accent hover:text-accent"
              >
                View site ↗
              </Link>
            </div>
          </div>
          <div className="mt-4">
            <AdminNav
              locale={locale}
              isAdmin={user.role === "ADMIN"}
              pendingComments={pendingComments}
            />
          </div>
        </div>
      </div>

      <div className="wrap py-8">{children}</div>
    </div>
  );
}
