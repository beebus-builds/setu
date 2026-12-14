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

  return (
    <div className="wrap max-w-md py-12 lg:py-16">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">{dict.brand}</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">{dict.auth.signInTitle}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{dict.auth.signInSubtitle}</p>

      <div className="mt-7 rounded-2xl border border-line bg-paper-deep/40 p-5 sm:p-6">
        <AuthForm mode="login" locale={locale} next={next} dict={dict} />
      </div>

      <div className="mt-5 rounded-xl border border-dashed border-line p-4 text-[11.5px] leading-relaxed text-muted">
        <p className="font-semibold text-ink-soft">Newsroom demo access</p>
        <p className="mt-1">
          Editor: <code className="text-ink">editor@setu.news</code> · password{" "}
          <code className="text-ink">REDACTED</code>
        </p>
        <p className="mt-1">
          Admin: <code className="text-ink">admin@setu.news</code> · password{" "}
          <code className="text-ink">REDACTED</code>
        </p>
        <p className="mt-1">Remove these accounts (or change the passwords) before going live.</p>
      </div>

      <p className="mt-6 text-xs text-muted">
        <Link href={`/${locale}`} className="hover:text-accent">
          ← {dict.brand}
        </Link>
      </p>
    </div>
  );
}
