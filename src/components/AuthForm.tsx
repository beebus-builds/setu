"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction, signUpAction, type AuthState } from "@/actions/auth";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/i18n";

export default function AuthForm({
  mode,
  locale,
  next,
  dict,
}: {
  mode: "login" | "register";
  locale: Locale;
  next?: string;
  dict: Dictionary;
}) {
  const action = mode === "login" ? signInAction : signUpAction;
  const [state, formAction, pending] = useActionState<AuthState, FormData>(action, null);

  const errorMessage =
    state?.error === "EMAIL_TAKEN"
      ? dict.auth.emailTaken
      : state?.error === "INVALID_INPUT"
        ? dict.auth.invalidInput
        : state?.error
          ? dict.auth.invalidCredentials
          : null;

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-accent";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}

      {mode === "register" && (
        <div>
          <label htmlFor="name" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            {dict.auth.name}
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            className={inputClass}
          />
        </div>
      )}

      <div>
        <label htmlFor="email" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          {dict.auth.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="password" className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
          {dict.auth.password}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={72}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className={inputClass}
        />
        {mode === "register" && <p className="mt-1 text-[11px] text-muted">{dict.auth.passwordHint}</p>}
      </div>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-xs text-accent">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark disabled:opacity-60"
      >
        {pending ? "…" : mode === "login" ? dict.auth.signIn : dict.auth.signUp}
      </button>

      <p className="text-center text-xs text-muted">
        {mode === "login" ? dict.auth.noAccount : dict.auth.hasAccount}{" "}
        <Link
          href={`/${locale}/${mode === "login" ? "register" : "login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-accent hover:text-accent-dark"
        >
          {mode === "login" ? dict.nav.signUp : dict.nav.signIn}
        </Link>
      </p>
    </form>
  );
}
