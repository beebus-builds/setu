"use client";

import { useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

type State = "unknown" | "unsupported" | "prompt" | "subscribing" | "subscribed" | "denied" | "error";

/**
 * Admin-only: enable Web Push approval notifications on this device
 * (the installed PWA on the admin's phone). One subscription per
 * device/browser; tapping Enable asks for notification permission.
 */
export default function PushSubscribeButton({
  publicKey,
  labels,
}: {
  publicKey: string;
  labels: { enable: string; enabled: string; denied: string; failed: string; unsupported: string };
}) {
  const [state, setState] = useState<State>("unknown");

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setState("unsupported");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const registration = await navigator.serviceWorker.ready;
        const existing = await registration.pushManager.getSubscription();
        if (cancelled) return;
        if (existing) setState("subscribed");
        else if (Notification.permission === "denied") setState("denied");
        else setState("prompt");
      } catch {
        if (!cancelled) setState("prompt");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const subscribe = async () => {
    setState("subscribing");
    try {
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "prompt");
        return;
      }
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
      });
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!res.ok) throw new Error(`subscribe HTTP ${res.status}`);
      setState("subscribed");
    } catch {
      setState("error");
    }
  };

  if (state === "unknown") {
    return (
      <button
        type="button"
        disabled
        className="rounded-full bg-ink px-4 py-2 text-[12.5px] font-semibold text-paper opacity-60"
      >
        {labels.enable}
      </button>
    );
  }
  if (state === "unsupported") {
    return <p className="text-[12px] leading-relaxed text-muted">{labels.unsupported}</p>;
  }
  if (state === "subscribed") {
    return (
      <p className="text-[12px] leading-relaxed text-jade" role="status">
        ✓ {labels.enabled}
      </p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void subscribe()}
        disabled={state === "subscribing"}
        className="rounded-full bg-ink px-4 py-2 text-[12.5px] font-semibold text-paper transition hover:bg-accent disabled:opacity-60"
      >
        {labels.enable}
      </button>
      {state === "denied" && <span className="text-[12px] text-muted">{labels.denied}</span>}
      {state === "error" && <span className="text-[12px] text-accent">{labels.failed}</span>}
    </div>
  );
}
