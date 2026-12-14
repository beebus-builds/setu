import Link from "next/link";
import { getDictionary } from "@/i18n/dictionaries";
import { getTopics } from "@/lib/articles";
import { locales, localeNames, type Locale } from "@/lib/i18n";

export default async function Footer({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const topics = await getTopics(locale);
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 bg-night text-paper">
      <div className="wrap grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
        <div>
          <Link href={`/${locale}`} className="flex items-baseline gap-2">
            <span className="font-serif text-3xl font-semibold text-paper">{dict.brand}</span>
            <span lang="ne" className="text-accent">
              {dict.brandNative}
            </span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-paper/60">{dict.tagline}</p>
          <p className="mt-4 max-w-xs text-xs leading-relaxed text-paper/40">{dict.footer.note}</p>
        </div>

        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-paper/40">
            {dict.footer.sections}
          </h2>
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
                <Link href={item.href} className="text-paper/75 transition hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-paper/40">
            {dict.footer.languages}
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {locales.map((option) => (
              <li key={option}>
                <Link
                  href={`/${option}`}
                  hrefLang={option}
                  className={`transition hover:text-white ${
                    option === locale ? "font-semibold text-white" : "text-paper/75"
                  }`}
                >
                  {localeNames[option]}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-paper/40">
            {dict.footer.about}
          </h2>
          <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-paper/75">
            {topics.slice(0, 5).map((topic) => (
              <li key={topic.slug}>
                <Link href={`/${locale}/topics/${topic.slug}`} className="transition hover:text-white">
                  {topic.name}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs text-paper/40">
            Kathmandu · Berlin
            <br />
            <span className="text-paper/50">editorial@setu.news</span>
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="wrap flex flex-col items-start justify-between gap-2 py-5 text-[11px] text-paper/40 sm:flex-row sm:items-center">
          <p>
            © {year} {dict.brand}. {dict.footer.rights}
          </p>
          <p className="uppercase tracking-[0.14em]">
            {locale === "ne" ? "नेपाल · जर्मनी · विश्व" : "Nepal · Germany · The World"}
          </p>
        </div>
      </div>
    </footer>
  );
}
