import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale, localeNames, locales } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import { getSavedArticles } from "@/lib/articles";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { updateLocaleAction, updateProfileAction } from "@/actions/auth";
import ArticleCard from "@/components/ArticleCard";
import PasswordForm from "@/components/PasswordForm";
import { BookmarkIcon } from "@/components/icons";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  return { title: getDictionary(raw).account.title, robots: { index: false } };
}

export default async function AccountPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(`/${locale}/account`)}`);

  const [record, saved] = await Promise.all([
    db.user.findUnique({ where: { id: user.id } }),
    getSavedArticles(user.id, locale),
  ]);

  if (!record) redirect(`/${locale}/login`);

  const inputClass =
    "mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent";

  return (
    <div className="wrap max-w-5xl py-10 lg:py-12">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            {dict.nav.home} · {dict.account.title}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold text-ink">{user.name}</h1>
          <p className="mt-1 text-sm text-muted">{user.email}</p>
        </div>
        <div className="text-right text-[11px] text-muted">
          <p className="rounded-full border border-line bg-surface px-3 py-1 font-medium text-ink-soft">
            {dict.account.role}: {dict.roles[user.role]}
          </p>
          <p className="mt-2">
            {dict.account.memberSince} {record ? formatDate(record.createdAt, locale) : "—"}
          </p>
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_20rem]">
        <section>
          <div className="flex items-center gap-2">
            <BookmarkIcon className="h-4 w-4 text-accent" />
            <h2 className="font-serif text-2xl font-semibold text-ink">{dict.account.savedTitle}</h2>
          </div>

          <div id="saved" className="mt-5">
            {saved.length > 0 ? (
              <div className="grid gap-8 sm:grid-cols-2">
                {saved.map((article) => (
                  <ArticleCard key={article.id} article={article} locale={locale} dict={dict} />
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-line bg-surface/60 px-5 py-10 text-center text-sm text-muted">
                {dict.account.noSaved}
              </p>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
              {dict.account.profile}
            </h2>
            <form action={updateProfileAction} className="mt-3 space-y-2">
              <label htmlFor="name" className="text-[11px] font-medium text-muted">
                {dict.auth.name}
              </label>
              <input id="name" name="name" defaultValue={user.name} required minLength={2} maxLength={80} className={inputClass} />
              <button
                type="submit"
                className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-accent hover:text-accent"
              >
                {dict.ui.save}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
              {dict.account.language}
            </h2>
            <form action={updateLocaleAction} className="mt-3 space-y-2">
              <select name="locale" defaultValue={locale} className={inputClass} aria-label={dict.account.language}>
                {locales.map((option) => (
                  <option key={option} value={option}>
                    {localeNames[option]}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-full border border-line px-4 py-1.5 text-xs font-semibold text-ink-soft transition hover:border-accent hover:text-accent"
              >
                {dict.account.updateLanguage}
              </button>
            </form>
          </section>

          <section className="rounded-xl border border-line bg-surface p-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink">
              {dict.auth.password}
            </h2>
            <div className="mt-3">
              <PasswordForm
                labels={{
                  current: dict.auth.password,
                  next: locale === "ne" ? "नयाँ पासवर्ड" : locale === "de" ? "Neues Passwort" : "New password",
                  submit: dict.ui.save,
                  success: dict.account.updated,
                  wrong: locale === "ne" ? "पुरानो पासवर्ड मिलेन।" : locale === "de" ? "Das aktuelle Passwort ist falsch." : "Current password is incorrect.",
                  invalid: dict.auth.passwordHint,
                }}
              />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
