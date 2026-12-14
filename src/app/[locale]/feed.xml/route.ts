import { getLatestArticles } from "@/lib/articles";
import { getDictionary } from "@/i18n/dictionaries";
import { absoluteUrl } from "@/lib/format";
import { htmlLang, isLocale, locales } from "@/lib/i18n";
import { xmlEscape } from "@/lib/seo";

export const revalidate = 3600;

const escape = xmlEscape;

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : "en";
  const dict = getDictionary(locale);
  const articles = await getLatestArticles(locale, 30);

  const items = articles
    .map((article) => {
      const link = absoluteUrl(`/${locale}/news/${article.slug}`);
      return `  <item>
    <title>${escape(article.title)}</title>
    <link>${escape(link)}</link>
    <guid isPermaLink="true">${escape(link)}</guid>
    <description>${escape(article.summary)}</description>
    <pubDate>${new Date(article.publishedAt).toUTCString()}</pubDate>${article.topic ? `
    <category>${escape(article.topic.name)}</category>` : ""}
  </item>`;
    })
    .join("\n");

  const channels = locales
    .map((option) => `    <atom:link rel="alternate" hreflang="${option}" href="${escape(absoluteUrl(`/${option}/feed.xml`))}" />`)
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(`${dict.brand} — ${dict.tagline}`)}</title>
    <link>${escape(absoluteUrl(`/${locale}`))}</link>
    <description>${escape(dict.seo.description)}</description>
    <language>${htmlLang[locale]}</language>
    <atom:link rel="self" type="application/rss+xml" href="${escape(absoluteUrl(`/${locale}/feed.xml`))}" />
${channels}
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
