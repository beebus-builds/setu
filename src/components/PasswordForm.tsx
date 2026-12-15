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
    "mt-1.5 w-full border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-ink";

  return (
    <form action={formAction} className="space-y-3">
      <div>
        <label htmlFor="currentPassword" className="font-sans text-[11px] text-muted">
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
        <label htmlFor="newPassword" className="font-sans text-[11px] text-muted">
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

      {state?.ok && <p className="text-[11.5px] text-jade">{labels.success}</p>}
      {state?.error === "CURRENT" && <p className="text-[11.5px] text-accent">{labels.wrong}</p>}
      {state?.error === "INVALID" && <p className="text-[11.5px] text-accent">{labels.invalid}</p>}

      <button
        type="submit"
        disabled={pending}
        className="border border-line px-3 py-1.5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition hover:border-ink hover:text-accent disabled:opacity-60"
      >
        {pending ? "…" : labels.submit}
      </button>
    </form>
  );
}
