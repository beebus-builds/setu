import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";
import { sections, sectionPath } from "@/lib/sections";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  return { title: getDictionary(raw).auth.signInTitle, robots: { index: false } };
}

export default async function LoginPage({ params, searchParams }: PageProps) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  if (await getCurrentUser()) redirect(`/${locale}/account`);

  const next = query.next?.startsWith("/") ? query.next : `/${locale}/account`;
  const year = new Date().getFullYear();

  return (
    <div className="wrap grid gap-10 py-10 lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-14 lg:py-16">
      {/* Left column: the paper introduces itself, desktop only. */}
      <aside className="hidden flex-col justify-between border-r border-line pr-14 lg:flex">
        <div>
          <Link href={`/${locale}`} className="flex items-baseline gap-2">
            <span className="font-serif text-[2rem] font-semibold leading-none tracking-[-0.015em] text-ink">
              {dict.brand}
            </span>
            <span lang="ne" className="font-serif text-lg leading-none text-accent">
              {dict.brandNative}
            </span>
          </Link>
          <p className="mt-5 max-w-[34ch] font-serif text-[1.6rem] leading-[1.15] text-ink-soft">
            {dict.tagline}
          </p>
          <p className="mt-3 max-w-[38ch] text-[13px] leading-relaxed text-muted">{dict.footer.note}</p>

          <nav aria-label={dict.footer.sections} className="mt-8">
            <p className="font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              {dict.footer.sections}
            </p>
            <ul className="mt-2 grid grid-cols-2 gap-x-8">
              {sections.slice(0, 6).map((section) => (
                <li key={section.slug} className="border-b border-line py-1.5">
                  <Link
                    href={sectionPath(locale, section.slug)}
                    className="text-[13px] text-ink-soft transition hover:text-accent"
                  >
                    {section.name[locale]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="mt-10 font-sans text-[10.5px] uppercase tracking-[0.14em] text-muted">
          © {year} {dict.brand}. {dict.footer.rights}
        </p>
      </aside>

      <div>
        <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent lg:hidden">
          {dict.brand}
        </p>
        <h1 className="mt-2 border-b border-ink pb-3 font-serif text-[2.1rem] font-medium leading-[1.05] tracking-[-0.02em] text-ink">
          {dict.auth.signInTitle}
        </h1>
        <p className="mt-3 max-w-[46ch] text-[13.5px] leading-relaxed text-muted">{dict.auth.signInSubtitle}</p>

        <div className="mt-6">
          <AuthForm mode="login" locale={locale} next={next} dict={dict} />
        </div>

        <p className="mt-6 font-sans text-[11px] uppercase tracking-[0.1em] text-muted">
          <Link href={`/${locale}`} className="transition hover:text-accent">
            ← {dict.brand}
          </Link>
        </p>
      </div>
    </div>
  );
}
