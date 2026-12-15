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
    "mt-1.5 w-full border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-ink";

  const headingClass = "font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-muted";
  const buttonClass =
    "border border-line px-3 py-1.5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-soft transition hover:border-ink hover:text-accent";

  return (
    <div className="wrap max-w-5xl py-8 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
        <div>
          <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent">
            {dict.account.title}
          </p>
          <h1 className="mt-2 font-serif text-[2.3rem] font-medium leading-[1.05] tracking-[-0.02em] text-ink">
            {user.name}
          </h1>
          <p className="mt-1 text-[13px] text-muted">{user.email}</p>
        </div>
        <div className="text-left font-sans text-[10.5px] uppercase tracking-[0.1em] text-muted sm:text-right">
          <p>
            {dict.account.role}: <span className="text-ink-soft">{dict.roles[user.role]}</span>
          </p>
          <p className="mt-1">
            {dict.account.memberSince} {record ? formatDate(record.createdAt, locale) : "—"}
          </p>
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_19rem] lg:gap-12">
        <section>
          <h2 className="border-b border-line pb-2 font-serif text-[1.5rem] font-medium text-ink">
            {dict.account.savedTitle}
          </h2>

          <div id="saved" className="mt-2 scroll-mt-24">
            {saved.length > 0 ? (
              <div className="grid gap-x-10 sm:grid-cols-2">
                {saved.map((article) => (
                  <div key={article.id} className="border-b border-line py-5">
                    <ArticleCard article={article} locale={locale} dict={dict} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-[13px] leading-relaxed text-muted">{dict.account.noSaved}</p>
            )}
          </div>
        </section>

        <aside className="space-y-8">
          <section className="border-t border-ink pt-3">
            <h2 className={headingClass}>{dict.account.profile}</h2>
            <form action={updateProfileAction} className="mt-2 space-y-2">
              <label htmlFor="name" className="font-sans text-[11px] text-muted">
                {dict.auth.name}
              </label>
              <input id="name" name="name" defaultValue={user.name} required minLength={2} maxLength={80} className={inputClass} />
              <button type="submit" className={buttonClass}>
                {dict.ui.save}
              </button>
            </form>
          </section>

          <section className="border-t border-line pt-3">
            <h2 className={headingClass}>{dict.account.language}</h2>
            <form action={updateLocaleAction} className="mt-2 space-y-2">
              <select name="locale" defaultValue={locale} className={inputClass} aria-label={dict.account.language}>
                {locales.map((option) => (
                  <option key={option} value={option}>
                    {localeNames[option]}
                  </option>
                ))}
              </select>
              <button type="submit" className={buttonClass}>
                {dict.account.updateLanguage}
              </button>
            </form>
          </section>

          <section className="border-t border-line pt-3">
            <h2 className={headingClass}>{dict.auth.password}</h2>
            <div className="mt-2">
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
