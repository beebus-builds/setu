"use client";

import { useActionState } from "react";
import { changePasswordAction, type PasswordState } from "@/actions/auth";

export default function PasswordForm({
  labels,
}: {
  labels: {
    current: string;
    next: string;
    submit: string;
    success: string;
    wrong: string;
    invalid: string;
  };
}) {
  const [state, formAction, pending] = useActionState<PasswordState, FormData>(
    changePasswordAction,
    null,
  );

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent";

  return (
    <form action={formAction} className="space-y-3">
      <div>
        <label htmlFor="currentPassword" className="text-[11px] font-medium text-muted">
          {labels.current}
        </label>
        <input
          id="currentPassword"
          name="currentPassword"
          type="password"
          required
          autoComplete="current-password"
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="newPassword" className="text-[11px] font-medium text-muted">
          {labels.next}
        </label>
        <input
          id="newPassword"
          name="newPassword"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          className={inputClass}
        />
      </div>

      {state?.ok && <p className="text-xs text-jade">{labels.success}</p>}
      {state?.error === "CURRENT" && <p className="text-xs text-accent">{labels.wrong}</p>}
      {state?.error === "INVALID" && <p className="text-xs text-accent">{labels.invalid}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-accent hover:text-accent disabled:opacity-60"
      >
        {pending ? "…" : labels.submit}
      </button>
    </form>
  );
}
