import Link from "next/link";
import { getCurrentUser, roleRank } from "@/lib/auth";
import { getDictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import { getTopics } from "@/lib/articles";
import type { Locale } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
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

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="wrap flex h-9 items-center justify-between gap-3 text-[10.5px] uppercase tracking-[0.16em] text-muted">
        <span className="truncate">{formatDate(new Date(), locale)}</span>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline">
            {locale === "ne" ? "काठमाडौं · बर्लिन" : locale === "de" ? "Kathmandu · Berlin" : "Kathmandu · Berlin"}
          </span>
          <LanguageSwitcher locale={locale} />
        </div>
      </div>

      <div className="border-t border-line/70">
        <div className="wrap flex items-center justify-between gap-4 py-3.5">
          <Link href={`/${locale}`} className="group flex items-baseline gap-2.5" aria-label={dict.brand}>
            <span className="font-serif text-[1.75rem] leading-none font-semibold tracking-tight text-ink">
              {dict.brand}
            </span>
            <span className="hidden text-[0.95rem] leading-none text-accent sm:inline" lang="ne">
              {dict.brandNative}
            </span>
            <span className="hidden border-l border-line pl-2.5 text-[9.5px] uppercase leading-tight tracking-[0.18em] text-muted lg:block">
              Nepal · Deutschland
              <br />
              {locale === "ne" ? "विश्व" : "World"}
            </span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[13px] font-medium text-ink-soft transition hover:text-accent"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href={`/${locale}/search`}
              aria-label={dict.nav.search}
              className="hidden rounded-full p-2 text-ink-soft transition hover:bg-paper-deep hover:text-accent sm:inline-flex"
            >
              <SearchIcon />
            </Link>

            {user ? (
              <>
                <Link
                  href={`/${locale}/account`}
                  aria-label={dict.nav.saved}
                  className="hidden rounded-full p-2 text-ink-soft transition hover:bg-paper-deep hover:text-accent sm:inline-flex"
                >
                  <BookmarkIcon />
                </Link>
                <details className="relative">
                  <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-line bg-surface py-1 pl-1 pr-3 transition hover:border-accent">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-paper">
                      {initials(user.name)}
                    </span>
                    <span className="hidden max-w-[8rem] truncate text-xs font-medium text-ink-soft sm:inline">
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
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-paper-deep"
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
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <Link
                  href={`/${locale}/login`}
                  className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-soft transition hover:text-accent"
                >
                  {dict.nav.signIn}
                </Link>
                <Link
                  href={`/${locale}/register`}
                  className="hidden rounded-full bg-accent px-3.5 py-1.5 text-[13px] font-semibold text-white transition hover:bg-accent-dark sm:inline-flex"
                >
                  {dict.nav.signUp}
                </Link>
              </div>
            )}

            <details className="group relative lg:hidden">
              <summary
                className="flex cursor-pointer list-none rounded-full p-2 text-ink-soft hover:bg-paper-deep"
                aria-label="Menu"
              >
                <MenuIcon />
              </summary>
              <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-line bg-surface p-2 shadow-xl">
                {nav.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-paper-deep"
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
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-paper-deep"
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
                      className="rounded-lg bg-paper-deep px-3 py-2 text-center text-sm font-medium"
                    >
                      {dict.nav.signIn}
                    </Link>
                    <Link
                      href={`/${locale}/register`}
                      className="rounded-lg bg-accent px-3 py-2 text-center text-sm font-semibold text-white"
                    >
                      {dict.nav.signUp}
                    </Link>
                  </div>
                )}
              </div>
            </details>
          </div>
        </div>
      </div>

      <div className="hidden border-t border-line/70 lg:block">
        <div className="wrap flex h-9 items-center gap-5 overflow-x-auto text-[11.5px] text-muted">
          <span className="shrink-0 font-semibold uppercase tracking-[0.14em] text-ink">
            {dict.nav.topics}
          </span>
          {topics.slice(0, 6).map((topic) => (
            <Link
              key={topic.slug}
              href={`/${locale}/topics/${topic.slug}`}
              className="shrink-0 transition hover:text-accent"
            >
              {topic.name}
            </Link>
          ))}
          <Link
            href={`/${locale}/topics`}
            className="ml-auto shrink-0 font-medium text-accent hover:text-accent-dark"
          >
            {dict.ui.viewAll} →
          </Link>
        </div>
      </div>
    </header>
  );
}
