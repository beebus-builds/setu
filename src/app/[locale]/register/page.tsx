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
    <div className="wrap max-w-md py-10 lg:py-14">
      <p className="font-sans text-[10.5px] font-semibold uppercase tracking-[0.15em] text-accent">
        {dict.brand}
      </p>
      <h1 className="mt-2 border-b border-ink pb-3 font-serif text-[2.1rem] font-medium leading-[1.05] tracking-[-0.02em] text-ink">
        {dict.auth.signUpTitle}
      </h1>
      <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{dict.auth.signUpSubtitle}</p>

      <div className="mt-6">
        <AuthForm mode="register" locale={locale} next={next} dict={dict} />
      </div>

      <p className="mt-6 font-sans text-[11px] uppercase tracking-[0.1em] text-muted">
        <Link href={`/${locale}`} className="transition hover:text-accent">
          ← {dict.brand}
        </Link>
      </p>
    </div>
  );
}
