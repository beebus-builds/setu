import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/format";
import { xmlEscape } from "@/lib/seo";

/**
 * Google News sitemap (last 48 hours). One URL per published translation
 * so every edition can surface in Top Stories / News tab in its language.
 */
export const revalidate = 900;

const escape = xmlEscape;

export async function GET() {
  const since = new Date(Date.now() - 48 * 60 * 60 * 1000);
  const articles = await db.article.findMany({
    where: { status: "PUBLISHED", demo: false, publishedAt: { gte: since, lte: new Date() } },
    select: {
      slug: true,
      publishedAt: true,
      translations: { select: { locale: true, title: true } },
    },
    orderBy: { publishedAt: "desc" },
    take: 1000,
  });

  const urls = articles
    .flatMap((article) =>
      article.translations.map((translation) => {
        const loc = absoluteUrl(`/${translation.locale}/news/${article.slug}`);
        const pubDate = (article.publishedAt ?? new Date()).toISOString();
        return `  <url>
    <loc>${escape(loc)}</loc>
    <news:news>
      <news:publication>
        <news:name>Setu</news:name>
        <news:language>${escape(translation.locale)}</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${escape(translation.title)}</news:title>
    </news:news>
  </url>`;
      }),
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
    },
  });
}
