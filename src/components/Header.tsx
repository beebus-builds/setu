import Link from "next/link";
import { getCurrentUser, roleRank } from "@/lib/auth";
import { getDictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { getTopics } from "@/lib/articles";
import type { Locale } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import NavLinks from "@/components/NavLinks";
import ThemeToggle from "@/components/ThemeToggle";
import { signOutAction } from "@/actions/auth";
import { BookmarkIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/icons";
import { initials } from "@/lib/format";

export default async function Header({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const [user, topics] = await Promise.all([getCurrentUser(), getTopics(locale)]);
  const isEditor = user ? roleRank[user.role] >= roleRank.EDITOR : false;

  const nav = [
    { href: `/${locale}`, label: dict.nav.home },
    { href: `/${locale}/news`, label: dict.nav.news },
    { href: `/${locale}/calendar`, label: dict.nav.calendar },
    { href: `/${locale}/prices`, label: dict.nav.prices },
    { href: `/${locale}/topics`, label: dict.nav.topics },
    { href: `/${locale}/search`, label: dict.nav.search },
    { href: `/${locale}/about`, label: dict.nav.about },
  ];

  const accountMenu = user ? (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 transition hover:border-accent">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink font-sans text-[11px] font-bold text-paper">
          {initials(user.name)}
        </span>
        <span className="hidden max-w-[8rem] truncate text-xs font-semibold text-ink-soft sm:inline">
          {user.name.split(" ")[0]}
        </span>
      </summary>
      <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-xl shadow-black/5">
        <p className="truncate px-3 pb-1 pt-2 text-[11px] text-muted">{user.email}</p>
        <Link
          href={`/${locale}/account`}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-paper-deep"
        >
          <UserIcon className="h-4 w-4" /> {dict.nav.account}
        </Link>
        <Link
          href={`/${locale}/account#saved`}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-paper-deep"
        >
          <BookmarkIcon className="h-4 w-4" /> {dict.nav.saved}
        </Link>
        {isEditor && (
          <Link
            href={`/${locale}/admin`}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-bold text-accent hover:bg-paper-deep"
          >
            {dict.nav.newsroom}
          </Link>
        )}
        <form action={signOutAction}>
          <button
            type="submit"
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-ink-soft hover:bg-paper-deep"
          >
            {dict.nav.signOut}
          </button>
        </form>
      </div>
    </details>
  ) : (
    <div className="flex items-center gap-1.5">
      <Link
        href={`/${locale}/login`}
        className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink-soft transition hover:text-accent"
      >
        {dict.nav.signIn}
      </Link>
      <Link
        href={`/${locale}/register`}
        className="hidden rounded-full bg-accent px-4 py-1.5 text-[13px] font-bold text-white shadow-sm shadow-accent/30 transition hover:bg-accent-dark sm:inline-flex"
      >
        {dict.nav.signUp}
      </Link>
    </div>
  );

  return (
    <>
      {/* Utility strip — scrolls away */}
      <div className="border-b border-line/80">
        <div className="wrap flex h-9 items-center justify-between gap-3 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
          <span className="truncate">{formatDate(new Date(), locale)}</span>
          <div className="flex items-center gap-3">
            <LanguageSwitcher locale={locale} />
          </div>
        </div>
      </div>

      {/* Nameplate — logo top-left, tasks top-right (no language promotion here;
          the edition reference lives in the footer). */}
      <header>
        <div className="wrap flex items-center justify-between gap-4 py-4 lg:py-5">
          <Link href={`/${locale}`} className="group shrink-0" aria-label={dict.brand}>
            <span className="flex items-baseline gap-2">
              <span className="font-serif text-[2rem] font-black leading-none tracking-tight text-ink lg:text-[2.8rem]">
                {dict.brand}
              </span>
              <span className="font-serif text-lg font-bold leading-none text-accent lg:text-xl" lang="ne">
                {dict.brandNative}
              </span>
            </span>
          </Link>

          <div className="flex items-center justify-end gap-2">
            <form
              action={`/${locale}/search`}
              method="get"
              role="search"
              className="mr-1 hidden items-center gap-1.5 rounded-full border border-line bg-surface py-1.5 pl-3.5 pr-1.5 transition focus-within:border-accent lg:flex"
            >
              <label htmlFor="header-search" className="sr-only">
                {dict.nav.search}
              </label>
              <input
                id="header-search"
                name="q"
                type="search"
                placeholder={dict.nav.search}
                className="w-32 bg-transparent text-[12px] font-medium text-ink outline-none transition-all placeholder:text-muted focus:w-44"
              />
              <button
                type="submit"
                aria-label={dict.nav.search}
                className="rounded-full bg-ink p-1.5 text-paper transition hover:bg-accent"
              >
                <SearchIcon />
              </button>
            </form>
            <Link
              href={`/${locale}/search`}
              aria-label={dict.nav.search}
              className="hidden rounded-full p-2 text-ink-soft transition hover:bg-paper-deep hover:text-accent sm:inline-flex lg:hidden"
            >
              <SearchIcon />
            </Link>
            {user && (
              <Link
                href={`/${locale}/account`}
                aria-label={dict.nav.saved}
                className="hidden rounded-full p-2 text-ink-soft transition hover:bg-paper-deep hover:text-accent sm:inline-flex"
              >
                <BookmarkIcon />
              </Link>
            )}
            <ThemeToggle locale={locale} />
            {accountMenu}
          </div>
        </div>
      </header>

      {/* Primary nav — the only sticky row */}
      <div className="rule-double-b sticky top-0 z-40 border-t-2 border-ink bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
        <div className="wrap flex h-11 items-center">
          <details className="group relative lg:hidden">
            <summary
              className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full py-2 pl-2 pr-3 text-ink-soft transition hover:text-accent"
              aria-label="Menu"
            >
              <MenuIcon />
              <span className="font-serif text-base font-black leading-none text-ink">
                {dict.brand}
                <span className="ml-1.5 font-bold text-accent" lang="ne">
                  {dict.brandNative}
                </span>
              </span>
              <span aria-hidden="true" className="text-[10px] text-muted transition-transform duration-300 group-open:rotate-180">
                ▾
              </span>
            </summary>
            <div className="absolute left-0 top-full z-50 mt-1.5 w-64 rounded-xl border border-line bg-surface p-2 shadow-xl">
              {nav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block rounded-lg px-3 py-3 text-[15px] font-medium text-ink-soft transition hover:bg-paper-deep active:bg-paper-deep"
                >
                  {item.label}
                </Link>
              ))}
              <div className="my-1.5 h-px bg-line" />
              {user ? (
                <>
                  <Link
                    href={`/${locale}/account`}
                    className="block rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-paper-deep"
                  >
                    {dict.nav.account}
                  </Link>
                  {isEditor && (
                    <Link
                      href={`/${locale}/admin`}
                      className="block rounded-lg px-3 py-2 text-sm font-bold text-accent hover:bg-paper-deep"
                    >
                      {dict.nav.newsroom}
                    </Link>
                  )}
                  <form action={signOutAction}>
                    <button
                      type="submit"
                      className="w-full rounded-lg px-3 py-2 text-left text-sm text-ink-soft hover:bg-paper-deep"
                    >
                      {dict.nav.signOut}
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex flex-col gap-1 p-1">
                  <Link
                    href={`/${locale}/login`}
                    className="rounded-lg bg-paper-deep px-3 py-2 text-center text-sm font-semibold"
                  >
                    {dict.nav.signIn}
                  </Link>
                  <Link
                    href={`/${locale}/register`}
                    className="rounded-lg bg-accent px-3 py-2 text-center text-sm font-bold text-white"
                  >
                    {dict.nav.signUp}
                  </Link>
                </div>
              )}
            </div>
          </details>

          <NavLinks locale={locale} items={nav} />

          <Link
            href={`/${locale}/search`}
            aria-label={dict.nav.search}
            className="ml-auto flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition hover:bg-paper-deep hover:text-accent active:bg-paper-deep lg:hidden"
          >
            <SearchIcon />
          </Link>
        </div>
      </div>

      {/* Desk strip — scrolls away under the sticky nav */}
      <div className="hidden border-b border-line bg-paper-deep/40 lg:block">
        <div className="wrap flex h-9 items-center gap-5 overflow-x-auto font-sans text-[11.5px] text-muted">
          <span className="shrink-0 font-extrabold uppercase tracking-[0.16em] text-ink">
            {dict.nav.topics}
          </span>
          {topics.slice(0, 6).map((topic) => (
            <Link
              key={topic.slug}
              href={`/${locale}/topics/${topic.slug}`}
              className="shrink-0 font-medium transition hover:text-accent"
            >
              {topic.name}
            </Link>
          ))}
          <Link
            href={`/${locale}/topics`}
            className="ml-auto shrink-0 font-bold text-accent hover:text-accent-dark"
          >
            {dict.ui.viewAll} →
          </Link>
        </div>
      </div>
    </>
  );
}
