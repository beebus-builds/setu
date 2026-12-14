import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/dictionaries";
import { isLocale } from "@/lib/i18n";
import { getCurrentUser } from "@/lib/auth";
import AuthForm from "@/components/AuthForm";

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

  const desks = [
    { href: `/${locale}/news`, label: dict.nav.news },
    { href: `/${locale}/calendar`, label: dict.nav.calendar },
    { href: `/${locale}/prices`, label: dict.nav.prices },
  ];

  return (
    <div className="wrap grid gap-10 py-10 lg:max-w-5xl lg:grid-cols-2 lg:gap-0 lg:py-16">
      {/* Editorial panel — desktop only; mobile goes straight to the form. */}
      <aside className="relative hidden flex-col justify-between overflow-hidden rounded-l-2xl bg-ink p-10 text-paper lg:flex">
        <Link href={`/${locale}`} className="flex items-baseline gap-2.5">
          <span className="font-serif text-4xl font-black tracking-tight">{dict.brand}</span>
          <span lang="ne" className="font-serif text-xl font-bold text-[#e0656b]">
            {dict.brandNative}
          </span>
        </Link>

        <div>
          <p className="font-serif text-3xl font-semibold leading-tight">{dict.tagline}</p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-paper/60">{dict.footer.note}</p>
          <nav aria-label={dict.footer.sections} className="mt-8 flex flex-wrap gap-2">
            {desks.map((desk) => (
              <Link
                key={desk.href}
                href={desk.href}
                className="rounded-full border border-paper/25 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.14em] transition hover:border-paper hover:bg-paper hover:text-ink"
              >
                {desk.label}
              </Link>
            ))}
          </nav>
        </div>

        <p className="text-[11px] uppercase tracking-[0.18em] text-paper/40">
          © {new Date().getFullYear()} {dict.brand}
        </p>
      </aside>

      <div className="lg:rounded-r-2xl lg:border lg:border-line lg:bg-surface lg:p-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent lg:hidden">
          {dict.brand}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">{dict.auth.signInTitle}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{dict.auth.signInSubtitle}</p>

        <div className="rise mt-7 rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(23,18,14,0.05)] sm:p-6 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <AuthForm mode="login" locale={locale} next={next} dict={dict} />
        </div>

        <p className="mt-6 text-xs text-muted">
          <Link href={`/${locale}`} className="inline-flex min-h-8 items-center transition hover:text-accent">
            ← {dict.brand}
          </Link>
        </p>
      </div>
    </div>
  );
}
