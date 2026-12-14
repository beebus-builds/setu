import { notFound, redirect } from "next/navigation";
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
  return { title: getDictionary(raw).auth.signUpTitle, robots: { index: false } };
}

export default async function RegisterPage({ params, searchParams }: PageProps) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  if (await getCurrentUser()) redirect(`/${locale}/account`);

  const next = query.next?.startsWith("/") ? query.next : `/${locale}/account`;

  return (
    <div className="wrap max-w-md py-12 lg:py-16">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">{dict.brand}</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-ink">{dict.auth.signUpTitle}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{dict.auth.signUpSubtitle}</p>

      <div className="mt-7 rounded-2xl border border-line bg-paper-deep/40 p-5 sm:p-6">
        <AuthForm mode="register" locale={locale} next={next} dict={dict} />
      </div>
    </div>
  );
}
