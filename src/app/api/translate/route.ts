import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { translateArticleFields, type TranslatableArticle } from "@/lib/auto-translate";
import { isLocale, type Locale } from "@/lib/i18n";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type CachedResult = {
  machine: boolean;
  locale: Locale;
  sourceLocale: Locale;
  title: string;
  summary: string;
  body: string;
};

/**
 * In-process cache keyed by article + target language + last edit time, so
 * the same story is only sent to a translation provider once while the
 * server instance is warm (and browsers also cache it in localStorage).
 */
const cache: Map<string, CachedResult> =
  (globalThis as { __setuTranslateCache?: Map<string, CachedResult> })
    .__setuTranslateCache ?? new Map();
(globalThis as { __setuTranslateCache?: Map<string, CachedResult> }).__setuTranslateCache =
  cache;

/**
 * POST { slug, to } — returns the article (title, summary, Markdown body)
 * in the target edition. Human translations are returned as-is; missing
 * editions are machine-translated from the master edition on demand.
 */
export async function POST(request: Request) {
  let slug: unknown;
  let toRaw: unknown;
  try {
    ({ slug, to: toRaw } = (await request.json()) as { slug?: unknown; to?: unknown });
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (
    typeof slug !== "string" ||
    slug.length === 0 ||
    slug.length > 300 ||
    !isLocale(toRaw)
  ) {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }
  const to: Locale = toRaw;

  const article = await db.article.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
      demo: false,
      publishedAt: { lte: new Date() },
    },
    include: { translations: true },
  });
  if (!article) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  const sourceRow =
    article.translations.find((t) => t.locale === "en") ?? article.translations[0];
  if (!sourceRow || !isLocale(sourceRow.locale)) {
    return NextResponse.json({ error: "no_source_edition" }, { status: 404 });
  }
  const sourceLocale: Locale = sourceRow.locale;

  const human = article.translations.find((t) => t.locale === to);
  if (human) {
    return NextResponse.json({
      machine: false,
      locale: to,
      sourceLocale,
      title: human.title,
      summary: human.summary,
      body: human.body,
    } satisfies CachedResult);
  }
  if (to === sourceLocale) {
    return NextResponse.json({
      machine: false,
      locale: to,
      sourceLocale,
      title: sourceRow.title,
      summary: sourceRow.summary,
      body: sourceRow.body,
    } satisfies CachedResult);
  }

  const cacheKey = `${article.id}:${to}:${article.updatedAt.toISOString()}`;
  const cached = cache.get(cacheKey);
  if (cached) return NextResponse.json(cached);

  try {
    const source: TranslatableArticle = {
      title: sourceRow.title,
      summary: sourceRow.summary,
      body: sourceRow.body,
    };
    const translated = await translateArticleFields(source, sourceLocale, to);
    const result: CachedResult = {
      machine: true,
      locale: to,
      sourceLocale,
      ...translated,
    };
    if (cache.size > 200) cache.clear();
    cache.set(cacheKey, result);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("[translate] failed", slug, sourceLocale, "->", to, error);
    return NextResponse.json({ error: "translation_failed" }, { status: 502 });
  }
}
