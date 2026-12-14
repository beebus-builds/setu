import * as webpushNamespace from "web-push";
import { db } from "@/lib/db";

// web-push is CommonJS: under tsx the module itself is the export, under
// Next.js/webpack it arrives as { default }. Normalise both shapes.
const webpush: typeof import("web-push") = ((
  webpushNamespace as unknown as {
    default?: typeof import("web-push");
  }
).default ?? webpushNamespace) as typeof import("web-push");

/**
 * Web Push (VAPID) sender for admin approval notifications.
 * Works in the Next.js server and in standalone tsx scripts (used by the
 * scheduled 21:45 newsroom run), so this module must not import
 * "server-only" or any React/Next-runtime APIs.
 *
 * Configuration (server env):
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY / VAPID_PUBLIC_KEY
 *   VAPID_PRIVATE_KEY            (secret — never commit)
 *   VAPID_SUBJECT                (mailto: contact, defaults to the newsroom)
 */

export type PushPayload = {
  title: string;
  body: string;
  /** Path opened when the notification is tapped (default: admin articles). */
  url?: string;
  tag?: string;
  /** When set, the notification shows an "Approve & publish" action that
   *  publishes that date's AI drafts (slugs prefixed YYYY-MM-DD-). */
  approveDate?: string;
};

export type PushSendResult = {
  configured: boolean;
  sent: number;
  failed: number;
  pruned: number;
  /** Admin subscriptions found (0 = nobody has enabled notifications yet). */
  subscriptions: number;
};

export function vapidPublicKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || process.env.VAPID_PUBLIC_KEY || undefined
  );
}

export function isPushConfigured(): boolean {
  return Boolean(vapidPublicKey() && process.env.VAPID_PRIVATE_KEY);
}

let configured = false;
function ensureConfigured(): boolean {
  if (!isPushConfigured()) return false;
  if (!configured) {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:editorial@setu.news",
      vapidPublicKey() as string,
      process.env.VAPID_PRIVATE_KEY as string,
    );
    configured = true;
  }
  return true;
}

/** Send a notification to every browser/app an ADMIN has subscribed. */
export async function sendPushToAdmins(payload: PushPayload): Promise<PushSendResult> {
  const result: PushSendResult = {
    configured: isPushConfigured(),
    sent: 0,
    failed: 0,
    pruned: 0,
    subscriptions: 0,
  };
  if (!result.configured) return result;

  const subscriptions = await db.pushSubscription.findMany({
    where: { user: { role: "ADMIN" } },
    select: { id: true, endpoint: true, p256dh: true, auth: true },
  });
  result.subscriptions = subscriptions.length;
  if (subscriptions.length === 0) return result;

  ensureConfigured();
  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? "/en/admin/articles?status=DRAFT",
    tag: payload.tag,
    approveDate: payload.approveDate,
  });

  await Promise.allSettled(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          message,
          { TTL: 60 * 60 * 12 },
        );
        result.sent += 1;
      } catch (error) {
        const status = (error as { statusCode?: number })?.statusCode;
        if (status === 404 || status === 410) {
          // Subscription is gone for good — prune it.
          await db.pushSubscription
            .delete({ where: { id: sub.id } })
            .catch(() => undefined);
          result.pruned += 1;
        } else {
          result.failed += 1;
        }
      }
    }),
  );
  return result;
}
