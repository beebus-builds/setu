import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { locales } from "@/lib/i18n";
import { siteUrl } from "@/lib/format";
import { sections } from "@/lib/sections";

export const revalidate = 3600;
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();

  const staticPaths = ["", "/news", "/calendar", "/prices", "/topics", "/culture", "/about"];
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    for (const path of staticPaths) {
      entries.push({
        url: `${base}/${locale}${path}`,
        lastModified: new Date(),
        changeFrequency: path === "" ? "hourly" : "daily",
        priority: path === "" ? 1 : 0.7,
        alternates: {
          languages: {
            ...Object.fromEntries(locales.map((option) => [option, `${base}/${option}${path}`])),
            "x-default": `${base}/en${path}`,
          },
        },
      });
    }
  }

  const [articles, topics] = await Promise.all([
    db.article.findMany({
      where: { status: "PUBLISHED", demo: false, publishedAt: { lte: new Date() } },
      select: {
        slug: true,
        updatedAt: true,
        translations: { select: { locale: true } },
      },
      orderBy: { publishedAt: "desc" },
      take: 5000,
    }),
    db.topic.findMany({
      select: {
        slug: true,
        articles: {
          where: { status: "PUBLISHED", demo: false, publishedAt: { lte: new Date() } },
          select: { updatedAt: true },
          orderBy: { updatedAt: "desc" },
          take: 1,
        },
      },
    }),
  ]);

  for (const topic of topics) {
    for (const locale of locales) {
      entries.push({
        url: `${base}/${locale}/topics/${topic.slug}`,
        lastModified: topic.articles[0]?.updatedAt ?? new Date(),
        changeFrequency: "daily",
        priority: 0.6,
        alternates: {
          languages: {
            ...Object.fromEntries(
              locales.map((option) => [option, `${base}/${option}/topics/${topic.slug}`]),
            ),
            "x-default": `${base}/en/topics/${topic.slug}`,
          },
        },
      });
    }
  }

  for (const section of sections) {
    if (section.slug === "culture") continue; // covered by the static /culture path
    for (const locale of locales) {
      entries.push({
        url: `${base}/${locale}/section/${section.slug}`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.7,
        alternates: {
          languages: {
            ...Object.fromEntries(
              locales.map((option) => [option, `${base}/${option}/section/${section.slug}`]),
            ),
            "x-default": `${base}/en/section/${section.slug}`,
          },
        },
      });
    }
  }

  for (const article of articles) {
    const available = article.translations
      .map((translation) => translation.locale)
      .filter((locale): locale is (typeof locales)[number] =>
        (locales as readonly string[]).includes(locale),
      );

    for (const locale of available) {
      entries.push({
        url: `${base}/${locale}/news/${article.slug}`,
        lastModified: article.updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
        alternates: {
          languages: {
            ...Object.fromEntries(
              available.map((option) => [option, `${base}/${option}/news/${article.slug}`]),
            ),
            "x-default": `${base}/en/news/${article.slug}`,
          },
        },
      });
    }
  }

  return entries;
}
