import Link from "next/link";
import { getDictionary } from "@/i18n/dictionaries";
import { getTopics } from "@/lib/articles";
import { locales, localeNames, type Locale } from "@/lib/i18n";

function BridgeArc({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 720 120" fill="none" aria-hidden="true" className={className}>
      <path d="M40 110 C 220 20, 500 20, 680 110" stroke="currentColor" strokeWidth="2" />
      <path d="M180 86 V110 M360 64 V110 M540 86 V110" stroke="currentColor" strokeWidth="2" />
      <circle cx="360" cy="38" r="7" fill="currentColor" stroke="none" />
      <path d="M0 110 H720" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export default async function Footer({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const topics = await getTopics(locale);
  const year = new Date().getFullYear();

  const linkClass =
    "inline-block text-paper/70 transition duration-200 hover:translate-x-1 hover:text-white";
  const headingClass = "font-sans text-[10px] font-extrabold uppercase tracking-[0.24em] text-paper/40";

  return (
    <footer className="relative mt-24 overflow-hidden bg-night text-paper">
      <div className="h-[3px] bg-accent" aria-hidden="true" />
      <BridgeArc className="pointer-events-none absolute left-1/2 top-10 w-[min(90vw,720px)] -translate-x-1/2 text-paper/[0.07]" />

      <div className="wrap relative grid gap-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        <div>
          <Link href={`/${locale}`} className="flex items-baseline gap-2.5">
            <span className="font-serif text-4xl font-black tracking-tight text-paper">{dict.brand}</span>
            <span lang="ne" className="font-serif text-xl font-bold text-[#e0656b]">
              {dict.brandNative}
            </span>
          </Link>
          <p className="mt-4 max-w-xs font-serif text-lg italic leading-snug text-paper/85">
            {dict.tagline}
          </p>
          <p className="mt-3 max-w-xs text-xs leading-relaxed text-paper/45">{dict.footer.note}</p>
        </div>

        <nav aria-label="Footer">
          <h2 className={headingClass}>{dict.footer.sections}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              { href: `/${locale}/news`, label: dict.nav.news },
              { href: `/${locale}/calendar`, label: dict.nav.calendar },
              { href: `/${locale}/prices`, label: dict.nav.prices },
              { href: `/${locale}/topics`, label: dict.nav.topics },
              { href: `/${locale}/search`, label: dict.nav.search },
              { href: `/${locale}/about`, label: dict.nav.about },
            ].map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={headingClass}>{dict.footer.languages}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {locales.map((option) => (
              <li key={option}>
                <Link
                  href={`/${option}`}
                  hrefLang={option}
                  className={`${linkClass} ${option === locale ? "font-bold text-white" : ""}`}
                >
                  {localeNames[option]}
                  {option === locale && <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" aria-hidden="true" />}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className={headingClass}>{dict.footer.about}</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {topics.slice(0, 5).map((topic) => (
              <li key={topic.slug}>
                <Link href={`/${locale}/topics/${topic.slug}`} className={linkClass}>
                  {topic.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs leading-relaxed text-paper/45">
            {locale === "ne" ? "नेपाल · जर्मनी · विश्व" : "Nepal · Germany · The World"}
            <br />
            <a href="mailto:editorial@setu.news" className="font-semibold text-paper/70 transition hover:text-white">
              editorial@setu.news
            </a>
          </p>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none relative select-none text-center font-serif text-[22vw] font-black leading-[0.62] text-paper/[0.045]"
      >
        <span className="translate-y-[30%] whitespace-nowrap">
          {dict.brand} {dict.brandNative}
        </span>
      </div>

      <div className="relative border-t border-white/10 bg-night">
        <div className="wrap flex flex-col items-start justify-between gap-2 py-5 font-sans text-[11px] text-paper/45 sm:flex-row sm:items-center">
          <p>
            © {year} {dict.brand}. {dict.footer.rights}
          </p>
          <p className="font-bold uppercase tracking-[0.18em]">
            {locale === "ne" ? "हर भाषामा विश्व" : locale === "de" ? "Die Welt in drei Sprachen" : "The world in three languages"}
          </p>
        </div>
      </div>
    </footer>
  );
}
