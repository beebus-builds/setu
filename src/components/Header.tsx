import Link from "next/link";
import { getCurrentUser, roleRank } from "@/lib/auth";
import { getDictionary } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import MiniBrand from "@/components/MiniBrand";
import NavLinks from "@/components/NavLinks";
import ThemeToggle from "@/components/ThemeToggle";
import { signOutAction } from "@/actions/auth";
import { BookmarkIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from "@/components/icons";
import { initials } from "@/lib/format";
import { sections, sectionPath } from "@/lib/sections";

export default async function Header({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const [user] = await Promise.all([getCurrentUser()]);
  const isEditor = user ? roleRank[user.role] >= roleRank.EDITOR : false;

  const sectionItems = sections.map((section) => ({
    href: sectionPath(locale, section.slug),
    label: section.name[locale],
  }));

  const deskLinks = [
    { href: `/${locale}/news`, label: dict.nav.news },
    { href: `/${locale}/calendar`, label: dict.nav.calendar },
    { href: `/${locale}/prices`, label: dict.nav.prices },
    { href: `/${locale}/topics`, label: dict.nav.topics },
    { href: `/${locale}/about`, label: dict.nav.about },
  ];

  const accountMenu = user ? (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 border-b border-transparent py-1 transition hover:border-line-strong">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink font-sans text-[10px] font-semibold tracking-wide text-paper">
          {initials(user.name)}
        </span>
        <span className="hidden max-w-[7rem] truncate text-[12px] font-medium text-ink-soft sm:inline">
          {user.name.split(" ")[0]}
        </span>
      </summary>
      <div className="menu-pop absolute right-0 top-full z-50 mt-2 w-56 border border-line bg-surface py-1">
        <p className="truncate border-b border-line px-4 pb-2 pt-2 text-[11px] text-muted">
          {user.email}
        </p>
        <Link
          href={`/${locale}/account`}
          className="flex items-center gap-2 px-4 py-2 text-[13px] text-ink-soft hover:text-accent"
        >
          <UserIcon className="h-4 w-4" /> {dict.nav.account}
        </Link>
        <Link
          href={`/${locale}/account#saved`}
          className="flex items-center gap-2 px-4 py-2 text-[13px] text-ink-soft hover:text-accent"
        >
          <BookmarkIcon className="h-4 w-4" /> {dict.nav.saved}
        </Link>
        {isEditor && (
          <Link
            href={`/${locale}/admin`}
            className="flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-accent hover:text-accent-dark"
          >
            {dict.nav.newsroom}
          </Link>
        )}
        <form action={signOutAction} className="border-t border-line">
          <button
            type="submit"
            className="w-full px-4 py-2 text-left text-[13px] text-ink-soft hover:text-accent"
          >
            {dict.nav.signOut}
          </button>
        </form>
      </div>
    </details>
  ) : (
    <div className="flex items-center gap-3">
      <Link
        href={`/${locale}/login`}
        className="text-[12px] font-medium text-ink-soft transition hover:text-accent"
      >
        {dict.nav.signIn}
      </Link>
      <Link
        href={`/${locale}/register`}
        className="hidden border-l border-line pl-3 text-[12px] font-medium text-accent transition hover:text-accent-dark sm:inline"
      >
        {dict.nav.signUp}
      </Link>
    </div>
  );

  return (
    <>
      {/* Utility strip — the paper's small print: date, desks, edition. */}
      <div className="border-b border-line">
        <div className="wrap flex h-9 items-center justify-between gap-4 font-sans text-[10.5px] uppercase tracking-[0.13em] text-muted">
          <span className="truncate">{formatDate(new Date(), locale)}</span>
          <div className="flex items-center gap-4">
            <Link href={`/${locale}/calendar`} className="hidden transition hover:text-accent sm:inline">
              {dict.nav.calendar}
            </Link>
            <Link href={`/${locale}/prices`} className="hidden transition hover:text-accent sm:inline">
              {dict.nav.prices}
            </Link>
            <Link href={`/${locale}/topics`} className="hidden transition hover:text-accent md:inline">
              {dict.nav.topics}
            </Link>
            <Link href={`/${locale}/about`} className="hidden transition hover:text-accent md:inline">
              {dict.nav.about}
            </Link>
            <span className="hidden h-3 w-px bg-line sm:inline-block" aria-hidden="true" />
            <LanguageSwitcher locale={locale} />
            <ThemeToggle locale={locale} />
          </div>
        </div>
      </div>

      {/* Nameplate */}
      <header className="border-b border-line">
        <div className="wrap grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-4 lg:py-6">
          <div className="flex items-center gap-2">
            <details className="group relative lg:hidden">
              <summary
                className="flex h-9 w-9 cursor-pointer list-none items-center justify-center text-ink-soft transition hover:text-accent active:scale-90"
                aria-label={dict.nav.topics}
              >
                <span className="icon-swap">
                  <MenuIcon className="icon-main" />
                  <CloseIcon className="icon-alt" />
                </span>
              </summary>
              <div className="menu-pop absolute left-0 top-full z-50 mt-1 w-60 border border-line bg-surface py-1">
                {sectionItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block px-4 py-2.5 text-[14px] text-ink-soft hover:text-accent"
                  >
                    {item.label}
                  </Link>
                ))}
                <div className="my-1 border-t border-line" />
                {deskLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block px-4 py-2 text-[12px] uppercase tracking-[0.1em] text-muted hover:text-accent"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </details>
            <Link href={`/${locale}`} className="hidden truncate lg:block xl:block" aria-label={dict.brand}>
              <span className="kicker text-muted">{dict.tagline}</span>
            </Link>
          </div>

          <Link
            href={`/${locale}`}
            className="group flex items-baseline justify-center gap-2"
            aria-label={dict.brand}
          >
            <span className="font-serif text-[2.15rem] font-semibold leading-none tracking-[-0.015em] text-ink sm:text-[2.7rem] lg:text-[3.1rem]">
              {dict.brand}
            </span>
            <span
              className="font-serif text-base leading-none text-accent sm:text-lg lg:text-xl"
              lang="ne"
            >
              {dict.brandNative}
            </span>
          </Link>

          <div className="flex items-center justify-end gap-3">
            <form
              action={`/${locale}/search`}
              method="get"
              role="search"
              className="hidden items-center gap-1.5 border-b border-line-strong pb-1 transition focus-within:border-accent md:flex"
            >
              <label htmlFor="header-search" className="sr-only">
                {dict.nav.search}
              </label>
              <input
                id="header-search"
                name="q"
                type="search"
                placeholder={dict.nav.search}
                className="w-24 bg-transparent text-[12px] text-ink outline-none transition-all placeholder:text-muted focus:w-36"
              />
              <button type="submit" aria-label={dict.nav.search} className="text-muted transition hover:text-accent">
                <SearchIcon className="h-4 w-4" />
              </button>
            </form>
            <Link
              href={`/${locale}/search`}
              aria-label={dict.nav.search}
              className="text-ink-soft transition hover:text-accent md:hidden"
            >
              <SearchIcon className="h-5 w-5" />
            </Link>
            {user && (
              <Link
                href={`/${locale}/account`}
                aria-label={dict.nav.saved}
                className="hidden text-ink-soft transition hover:text-accent sm:inline-flex"
              >
                <BookmarkIcon className="h-5 w-5" />
              </Link>
            )}
            {accountMenu}
          </div>
        </div>
      </header>

      {/* Section bar — the only sticky row. Once the page scrolls, the
          nameplate re-appears at its right end and the bar gains a shadow. */}
      <div className="rule-double-b site-sticky sticky top-0 z-40 bg-paper">
        <div className="wrap relative">
          <NavLinks locale={locale} items={sectionItems} />
          <MiniBrand brand={dict.brand} brandNative={dict.brandNative} />
        </div>
      </div>
    </>
  );
}
