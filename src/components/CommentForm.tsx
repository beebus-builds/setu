"use client";

import { useActionState } from "react";
import { submitCommentAction, type CommentState } from "@/actions/comments";
import type { Locale } from "@/lib/i18n";

export default function CommentForm({
  articleId,
  locale,
  placeholder,
  submitLabel,
  pendingMessage,
  parentId,
  compact = false,
}: {
  articleId: string;
  locale: Locale;
  placeholder: string;
  submitLabel: string;
  pendingMessage: string;
  parentId?: string;
  compact?: boolean;
}) {
  const [state, formAction, pending] = useActionState<CommentState, FormData>(
    submitCommentAction,
    null,
  );

  if (state?.ok) {
    return (
      <p role="status" className="rounded-lg border border-jade/25 bg-jade/5 px-3 py-2 text-xs text-jade">
        {pendingMessage}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="articleId" value={articleId} />
      <input type="hidden" name="locale" value={locale} />
      {parentId && <input type="hidden" name="parentId" value={parentId} />}
      <textarea
        name="body"
        required
        minLength={2}
        maxLength={2000}
        rows={compact ? 2 : 3}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-sm leading-relaxed text-ink outline-none transition placeholder:text-muted/70 focus:border-accent"
      />
      {state?.error && (
        <p role="alert" className="text-[11.5px] text-accent">
          {state.error === "AUTH"
            ? "Please sign in again."
            : "Your comment could not be posted. Please try again."}
        </p>
      )}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-paper transition hover:bg-accent disabled:opacity-60"
        >
          {pending ? "…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
