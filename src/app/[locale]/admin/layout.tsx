import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser, roleRank } from "@/lib/auth";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import AdminNav from "@/components/admin/AdminNav";
import { isPushConfigured, vapidPublicKey } from "@/lib/push";
import PushSubscribeButton from "@/components/PushSubscribeButton";
import { approveAllAiDraftsAction } from "@/actions/articles";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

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
  const aiDraftCount =
    user.role === "ADMIN"
      ? await db.article.count({ where: { status: "DRAFT", origin: "AI", demo: false } })
      : 0;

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

      {user.role === "ADMIN" && (
        <div className="wrap pt-6">
          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
              Approval notifications (this device)
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Enable push on the phone with Setu installed as a PWA. When the daily
              21:45 run prepares that day’s drafts, you’ll get a notification with
              Approve &amp; publish and Review actions.
            </p>
            <div className="mt-3">
              {isPushConfigured() && vapidPublicKey() ? (
                <PushSubscribeButton
                  publicKey={vapidPublicKey() as string}
                  labels={{
                    enable: "Enable notifications on this device",
                    enabled: "Notifications on — this device will receive approval prompts.",
                    denied: "Notifications are blocked for this site; allow them in browser settings.",
                    failed: "Could not enable notifications — try again on the installed PWA.",
                    unsupported:
                      "Push notifications aren’t supported in this browser. On iPhone, add Setu to the Home Screen first (iOS 16.4+).",
                  }}
                />
              ) : (
                <p className="text-[12px] leading-relaxed text-muted">
                  Push is not configured on the server yet (missing VAPID keys in
                  environment variables).
                </p>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3">
              {aiDraftCount > 0 ? (
                <form action={approveAllAiDraftsAction}>
                  <input type="hidden" name="locale" value={locale} />
                  <ConfirmSubmitButton
                    message={`Publish all ${aiDraftCount} AI draft${aiDraftCount === 1 ? "" : "s"} now?`}
                    className="rounded-full bg-accent px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-accent-dark"
                  >
                    Approve &amp; publish all AI drafts ({aiDraftCount})
                  </ConfirmSubmitButton>
                </form>
              ) : (
                <span className="text-[12px] text-muted">No AI drafts waiting for approval.</span>
              )}
              <span className="text-[11.5px] text-muted">
                Publishes every AI-prepared draft in the desk, in all editions.
              </span>
            </div>
          </section>
        </div>
      )}

      <div className="wrap py-8">{children}</div>
    </div>
  );
}
