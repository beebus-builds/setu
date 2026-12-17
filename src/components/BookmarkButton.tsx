"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookmarkIcon, CheckIcon } from "@/components/icons";
import { toggleBookmarkAction } from "@/actions/bookmarks";
import type { Locale } from "@/lib/i18n";

export default function BookmarkButton({
  articleId,
  initialSaved,
  locale,
  saveLabel,
  savedLabel,
  nextPath,
  variant = "default",
}: {
  articleId: string;
  initialSaved: boolean;
  locale: Locale;
  saveLabel: string;
  savedLabel: string;
  nextPath: string;
  variant?: "default" | "icon";
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const onClick = () => {
    const optimistic = !saved;
    setSaved(optimistic);

    startTransition(async () => {
      const result = await toggleBookmarkAction(articleId);
      if ("error" in result) {
        setSaved(!optimistic);
        if (result.error === "AUTH") {
          router.push(`/${locale}/login?next=${encodeURIComponent(nextPath)}`);
        }
        return;
      }
      setSaved(result.saved);
    });
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        aria-pressed={saved}
        aria-label={saved ? savedLabel : saveLabel}
        className="p-2 text-ink-soft transition hover:text-accent active:scale-90"
      >
        <BookmarkIcon filled={saved} className={`h-5 w-5 transition-colors ${saved ? "text-accent" : ""}`} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      aria-pressed={saved}
      className={`inline-flex items-center gap-2 border px-3 py-1.5 text-[11.5px] font-medium transition active:scale-[.97] ${
        saved
          ? "border-accent text-accent"
          : "border-line text-ink-soft hover:border-ink hover:text-accent"
      }`}
    >
      {saved ? <CheckIcon /> : <BookmarkIcon className="h-4 w-4" />}
      {saved ? savedLabel : saveLabel}
    </button>
  );
}
