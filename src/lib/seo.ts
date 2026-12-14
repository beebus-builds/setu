import { absoluteUrl, siteUrl } from "@/lib/format";
import { htmlLang, locales, type Locale } from "@/lib/i18n";

export const SITE_NAME = "Setu";
export const SITE_NATIVE_NAME = "सेतु";
export const CONTACT_EMAIL = "editorial@setu.news";
export const organizationId = `${siteUrl()}/#organization`;
export const websiteId = `${siteUrl()}/#website`;

export function absolutize(url: string | null | undefined) {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return absoluteUrl(url.startsWith("/") ? url : `/${url}`);
}

export function xmlEscape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** NewsMediaOrganization + WebSite (with sitelinks SearchAction) as JSON-LD @graph. */
export function siteGraph(locale: Locale) {
  const origin = siteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsMediaOrganization",
        "@id": organizationId,
        name: SITE_NAME,
        alternateName: ["Setu News", SITE_NATIVE_NAME],
        url: `${origin}/${locale}`,
        slogan: "News from Nepal, Germany and the Nepali world",
        email: CONTACT_EMAIL,
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/favicon.svg"),
          width: 64,
          height: 64,
        },
        address: [
          {
            "@type": "PostalAddress",
            addressLocality: "Kathmandu",
            addressCountry: "NP",
          },
          {
            "@type": "PostalAddress",
            addressLocality: "Berlin",
            addressCountry: "DE",
          },
        ],
        areaServed: ["NP", "DE", "Worldwide"],
        knowsLanguage: locales.map((option) => htmlLang[option]),
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: `${origin}/${locale}`,
        name: SITE_NAME,
        inLanguage: locales.map((option) => htmlLang[option]),
        publisher: { "@id": organizationId },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${origin}/${locale}/search?q={search_query}`,
          },
          "query-input": "required name=search_query",
        },
      },
    ],
  };
}

export function breadcrumbGraph(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqGraph(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
