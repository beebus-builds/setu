"use client";

import { useEffect, useState } from "react";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

/**
 * Registers the service worker in production and surfaces the browser's install
 * prompt. In development the worker stays off so hot reload is never served
 * stale assets.
 */
export default function PwaRegister({
  brand,
  installLabel,
  dismissLabel,
}: {
  brand: string;
  installLabel: string;
  dismissLabel: string;
}) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem("setu-install-dismissed") === "1");
    } catch {
      setDismissed(false);
    }

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
      setDismissed(false);
    };
    const onInstalled = () => setPromptEvent(null);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!promptEvent || dismissed) return null;

  const install = async () => {
    const event = promptEvent;
    try {
      await event.prompt();
      await event.userChoice.catch(() => undefined);
    } finally {
      setPromptEvent(null);
    }
  };

  const dismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem("setu-install-dismissed", "1");
    } catch {
      // Private mode — the prompt simply reappears next time.
    }
  };

  return (
    <div
      className="fixed bottom-4 left-4 right-4 z-50 rounded-xl border border-line bg-surface p-3 shadow-xl shadow-black/10 sm:left-auto sm:w-80"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-10 w-10 rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-ink">{brand}</p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label={dismissLabel}
          className="rounded-full p-1 text-muted transition hover:bg-paper-deep hover:text-ink"
        >
          ×
        </button>
      </div>
      <div className="mt-2.5 flex gap-2">
        <button
          type="button"
          onClick={install}
          className="flex-1 rounded-full bg-accent px-3 py-1.5 text-[12px] font-semibold text-white transition hover:bg-accent-dark"
        >
          {installLabel}
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="rounded-full border border-line px-3 py-1.5 text-[12px] font-medium text-ink-soft transition hover:border-accent"
        >
          {dismissLabel}
        </button>
      </div>
    </div>
  );
}
