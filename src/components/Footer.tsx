import Link from "next/link";
import { getDictionary } from "@/i18n/dictionaries";
import { locales, localeNames, type Locale } from "@/lib/i18n";
import { siteUrl } from "@/lib/format";
import { sections, sectionPath } from "@/lib/sections";

/**
 * The colophon. Rules, small caps and links — the part of a newspaper that
 * tells you who makes it and where the rest of it is.
 */
export default async function Footer({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const year = new Date().getFullYear();

  const linkClass = "text-[13px] text-ink-soft transition hover:text-accent";
  const headingClass =
    "font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-muted";

  const deskLinks = [
    { href: `/${locale}/news`, label: dict.nav.news },
    { href: `/${locale}/calendar`, label: dict.nav.calendar },
    { href: `/${locale}/prices`, label: dict.nav.prices },
    { href: `/${locale}/topics`, label: dict.nav.topics },
    { href: `/${locale}/search`, label: dict.nav.search },
    { href: `/${locale}/about`, label: dict.nav.about },
  ];

  return (
    <footer className="mt-16 border-t-2 border-ink bg-paper">
      <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-12">
        <div>
          <Link href={`/${locale}`} className="flex items-baseline gap-2" aria-label={dict.brand}>
            <span className="font-serif text-[1.9rem] font-semibold leading-none tracking-[-0.015em] text-ink">
              {dict.brand}
            </span>
            <span lang="ne" className="font-serif text-base text-accent">
              {dict.brandNative}
            </span>
          </Link>
          <p className="mt-3 max-w-[34ch] font-serif text-[15px] leading-snug text-ink-soft">
            {dict.tagline}
          </p>
          <p className="mt-3 max-w-[38ch] text-[11.5px] leading-relaxed text-muted">{dict.footer.note}</p>
        </div>

        <nav aria-label="Footer sections">
          <h2 className={headingClass}>{dict.footer.sections}</h2>
          <ul className="mt-3 space-y-1.5">
            {sections.map((section) => (
              <li key={section.slug}>
                <Link href={sectionPath(locale, section.slug)} className={linkClass}>
                  {section.name[locale]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={headingClass}>{dict.footer.about}</h2>
          <ul className="mt-3 space-y-1.5">
            {deskLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={headingClass}>{dict.footer.languages}</h2>
          <ul className="mt-3 space-y-1.5">
            {locales.map((option) => (
              <li key={option}>
                <Link
                  href={`/${option}`}
                  hrefLang={option}
                  className={`${linkClass} ${option === locale ? "font-semibold text-ink" : ""}`}
                >
                  {localeNames[option]}
                  {option === locale && (
                    <span
                      className="ml-2 inline-block h-1 w-1 bg-accent align-middle"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
            <a
              href="mailto:editorial@setu.news"
              className="text-ink-soft underline decoration-line underline-offset-2 transition hover:text-accent"
            >
              editorial@setu.news
            </a>
          </p>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="wrap flex flex-col items-start justify-between gap-2 py-4 font-sans text-[10.5px] uppercase tracking-[0.1em] text-muted sm:flex-row sm:items-center">
          <p>
            © {year} {dict.brand}. {dict.footer.rights}
          </p>
          <p className="tabular-nums">{new URL(siteUrl()).host}</p>
        </div>
      </div>
    </footer>
  );
}
