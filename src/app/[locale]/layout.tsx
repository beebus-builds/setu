import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import Script from "next/script";
import { Inter, Newsreader, Noto_Sans_Devanagari, Noto_Serif_Devanagari } from "next/font/google";

/* Self-hosted type system (see globals.css @theme):
 * Newsreader for headlines, standfirsts and the wordmark — a text-first
 * newspaper serif with a true optical-size axis; Inter for body copy, kickers
 * and navigation. Devanagari uses the Noto companions so नेपाली keeps the
 * same weight and rhythm as the Latin editions. */
const display = Newsreader({
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
  variable: "--font-display",
  display: "swap",
});
const displayDev = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-display-dev",
  display: "swap",
});
const sans = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-ui",
  display: "swap",
});
const sansDev = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-sans-dev",
  display: "swap",
});
import "@/app/globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PwaRegister from "@/components/PwaRegister";
import BackToTop from "@/components/BackToTop";
import { getDictionary } from "@/i18n/dictionaries";
import { getCurrentUser } from "@/lib/auth";
import { htmlLang, isLocale, locales, type Locale } from "@/lib/i18n";
import { siteUrl } from "@/lib/format";
import { SITE_NAME, jsonLdString, siteGraph } from "@/lib/seo";

type LayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export const viewport: Viewport = {
  themeColor: "#faf7f2",
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const dict = getDictionary(locale);

  const languages = Object.fromEntries(locales.map((option) => [option, `/${option}`]));

  const ogImage = `/${locale}/opengraph-image`;
  // Google Search Console token for setu-news.vercel.app (the HTML-file
  // verification at /google16490a921d5328f2.html is the primary proof; this
  // meta tag is the same property's fallback). Env still wins if rotated.
  const googleVerification =
    process.env.GOOGLE_SITE_VERIFICATION || "16490a921d5328f2";
  const bingVerification = process.env.BING_SITE_VERIFICATION || undefined;

  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: `${dict.brand} — ${dict.tagline}`,
      template: `%s · ${dict.brand}`,
    },
    description: dict.seo.description,
    keywords: dict.seo.keywords.split(",").map((word) => word.trim()).filter(Boolean),
    applicationName: dict.brand,
    authors: [{ name: `${dict.brand} Newsroom`, url: `/${locale}/about` }],
    creator: SITE_NAME,
    publisher: SITE_NAME,
    category: "News",
    classification: "News",
    referrer: "origin-when-cross-origin",
    formatDetection: { email: false, telephone: false, address: false },
    manifest: "/manifest.webmanifest",
    verification: {
      google: googleVerification,
      other: bingVerification ? { "msvalidate.01": bingVerification } : undefined,
    },
    alternates: {
      canonical: `/${locale}`,
      languages: { ...languages, "x-default": "/en" },
      types: { "application/rss+xml": `/${locale}/feed.xml` },
    },
    openGraph: {
      type: "website",
      siteName: dict.brand,
      locale: htmlLang[locale],
      alternateLocale: locales.filter((option) => option !== locale).map((option) => htmlLang[option]),
      title: `${dict.brand} — ${dict.tagline}`,
      description: dict.seo.description,
      url: `/${locale}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${dict.brand} — ${dict.tagline}` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${dict.brand} — ${dict.tagline}`,
      description: dict.seo.description,
      images: [ogImage],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    icons: {
      icon: [
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      shortcut: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
  };
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;
  const dict = getDictionary(locale);

  // Touch the session so personalised chrome stays consistent across pages.
  await getCurrentUser();

  return (
    <html
      lang={htmlLang[locale]}
      className={`${display.variable} ${displayDev.variable} ${sans.variable} ${sansDev.variable}`}
    >
      <Script id="theme-init" strategy="beforeInteractive">
        {`(function(){try{var t=localStorage.getItem('setu-theme');if(t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark')}}catch(e){}})()`}
      </Script>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
        >
          {locale === "de" ? "Zum Inhalt springen" : locale === "ne" ? "मुख्य सामग्रीमा जानुहोस्" : "Skip to content"}
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString(siteGraph(locale)) }}
        />
        <Header locale={locale} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer locale={locale} />
        <PwaRegister brand={dict.brand} installLabel={dict.pwa.install} dismissLabel={dict.pwa.dismiss} />
        <BackToTop locale={locale} />
        <span className="sr-only">{dict.tagline}</span>
      </body>
    </html>
  );
}
