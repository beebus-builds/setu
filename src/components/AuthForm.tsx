"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signInAction, signUpAction, type AuthState } from "@/actions/auth";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/lib/i18n";

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden="true">
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-[18px] w-[18px]" aria-hidden="true">
      <path d="M3 3l18 18" strokeLinecap="round" />
      <path d="M10.6 5.2A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.4 17.4 0 0 1-2.9 3.6M6.6 6.9A16.9 16.9 0 0 0 2 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

const strengthWords: Record<Locale, string[]> = {
  en: ["Weak", "Fair", "Good", "Strong"],
  ne: ["कमजोर", "ठीक छ", "राम्रो", "बलियो"],
  de: ["Schwach", "Mittel", "Gut", "Stark"],
};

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
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [passwordValue, setPasswordValue] = useState("");

  const errorMessage =
    state?.error === "EMAIL_TAKEN"
      ? dict.auth.emailTaken
      : state?.error === "INVALID_INPUT"
        ? dict.auth.invalidInput
        : state?.error
          ? dict.auth.invalidCredentials
          : null;

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:opacity-60";
  const labelClass =
    "text-[11px] font-semibold uppercase tracking-[0.12em] text-muted transition-colors group-focus-within:text-accent";

  const checkCaps = (event: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(event.getModifierState?.("CapsLock") ?? false);
  };

  const capsText =
    locale === "ne" ? "Caps Lock चालु छ" : locale === "de" ? "Feststelltaste ist aktiviert" : "Caps Lock is on";
  const showText =
    locale === "ne" ? "पासवर्ड देखाउनुहोस्" : locale === "de" ? "Passwort anzeigen" : "Show password";
  const hideText =
    locale === "ne" ? "पासवर्ड लुकाउनुहोस्" : locale === "de" ? "Passwort verbergen" : "Hide password";
  const pendingText =
    mode === "login"
      ? locale === "ne"
        ? "साइन इन हुँदैछ…"
        : locale === "de"
          ? "Anmeldung läuft…"
          : "Signing in…"
      : locale === "ne"
        ? "खाता बनाइँदैछ…"
        : locale === "de"
          ? "Konto wird erstellt…"
          : "Creating account…";

  const strength = [
    passwordValue.length >= 8,
    passwordValue.length >= 14,
    /[a-z]/.test(passwordValue) && /[A-Z]/.test(passwordValue),
    /\d/.test(passwordValue) || /[^A-Za-z0-9]/.test(passwordValue),
  ].filter(Boolean).length;
  const strengthBarClass = strength <= 1 ? "bg-accent" : strength === 2 ? "bg-gilt" : "bg-jade";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {next && <input type="hidden" name="next" value={next} />}

      {mode === "register" && (
        <div className="group">
          <label htmlFor="name" className={labelClass}>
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
            disabled={pending}
            className={inputClass}
          />
        </div>
      )}

      <div className="group">
        <label htmlFor="email" className={labelClass}>
          {dict.auth.email}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          autoFocus={mode === "login"}
          disabled={pending}
          className={inputClass}
        />
      </div>

      <div className="group">
        <label htmlFor="password" className={labelClass}>
          {dict.auth.password}
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            maxLength={72}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            disabled={pending}
            onChange={(event) => setPasswordValue(event.target.value)}
            onKeyDown={checkCaps}
            onKeyUp={checkCaps}
            onBlur={() => setCapsLock(false)}
            className={`${inputClass} pr-11`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? hideText : showText}
            aria-pressed={showPassword}
            title={showPassword ? hideText : showText}
            className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-paper-deep hover:text-accent active:scale-95"
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>

        {capsLock && (
          <p role="status" className="mt-1.5 text-[11px] font-medium text-accent">
            {capsText}
          </p>
        )}

        {mode === "register" && (
          <>
            <p className="mt-1 text-[11px] text-muted">{dict.auth.passwordHint}</p>
            {passwordValue.length > 0 && (
              <div className="mt-2" aria-live="polite">
                <div className="flex gap-1" aria-hidden="true">
                  {[0, 1, 2, 3].map((bar) => (
                    <span
                      key={bar}
                      className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                        bar < strength ? strengthBarClass : "bg-line"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.12em] text-muted">
                  {strengthWords[locale][Math.max(0, strength - 1)]}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {errorMessage && (
        <p
          key={errorMessage}
          role="alert"
          className="shake rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-xs text-accent"
        >
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-accent/25 transition hover:bg-accent-dark active:scale-[.99] disabled:opacity-70"
      >
        {pending ? (
          <>
            <Spinner />
            {pendingText}
          </>
        ) : mode === "login" ? (
          dict.auth.signIn
        ) : (
          dict.auth.signUp
        )}
      </button>

      <p className="text-center text-xs text-muted">
        {mode === "login" ? dict.auth.noAccount : dict.auth.hasAccount}{" "}
        <Link
          href={`/${locale}/${mode === "login" ? "register" : "login"}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="font-semibold text-accent underline-offset-4 transition hover:text-accent-dark hover:underline"
        >
          {mode === "login" ? dict.nav.signUp : dict.nav.signIn}
        </Link>
      </p>
    </form>
  );
}
