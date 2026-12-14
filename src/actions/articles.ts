"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireEditor } from "@/lib/auth";
import { db } from "@/lib/db";
import { defaultLocale, isLocale, type Locale } from "@/lib/i18n";
import { articleInputSchema, firstError, tagSlug } from "@/lib/validation";
import { enqueueSocialPosts } from "@/lib/social";

export type ArticleFormState = { error?: string } | null;

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function translationFrom(formData: FormData, locale: string) {
  const title = str(formData, `${locale}.title`);
  if (!title) return undefined;
  return {
    title,
    summary: str(formData, `${locale}.summary`),
    body: str(formData, `${locale}.body`),
    seoTitle: str(formData, `${locale}.seoTitle`),
    seoDescription: str(formData, `${locale}.seoDescription`),
  };
}

/**
 * Parse the editor's publish datetime. The browser sends a full ISO instant
 * (with Z); a bare "YYYY-MM-DDTHH:mm" from other clients is treated as UTC so
 * the result never depends on the server's timezone.
 */
function parsePublishDate(value: string): Date | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const hasZone = /Z$|[+-]\d{2}:?\d{2}$/.test(trimmed);
  const date = new Date(hasZone ? trimmed : `${trimmed}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function saveArticleAction(
  _prev: ArticleFormState,
  formData: FormData,
): Promise<ArticleFormState> {
  const user = await requireEditor();

  const rawLocale = formData.get("locale");
  const locale: Locale = isLocale(rawLocale) ? rawLocale : defaultLocale;

  const tagNames = str(formData, "tags")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
    .slice(0, 8);

  const payload = {
    id: str(formData, "id") || undefined,
    slug: str(formData, "slug"),
    topicId: str(formData, "topicId") || null,
    coverImage: str(formData, "coverImage"),
    coverCredit: str(formData, "coverCredit"),
    featured: formData.get("featured") === "on",
    status: str(formData, "status") || "DRAFT",
    publishedAt: str(formData, "publishedAt"),
    tagSlugs: tagNames.map(tagSlug),
    translations: {
      en: translationFrom(formData, "en"),
      ne: translationFrom(formData, "ne"),
      de: translationFrom(formData, "de"),
    },
  };

  const parsed = articleInputSchema.safeParse(payload);
  if (!parsed.success) {
    return { error: firstError(parsed.error) };
  }
  const input = parsed.data;

  let existing = null;
  if (input.id) {
    existing = await db.article.findUnique({ where: { id: input.id } });
    if (!existing) return { error: "Article not found" };
  }

  const slugOwner = await db.article.findUnique({
    where: { slug: input.slug },
    select: { id: true },
  });
  if (slugOwner && slugOwner.id !== input.id) {
    return { error: `SLUG_TAKEN:${input.slug}` };
  }

  let publishedAt: Date | null = existing?.publishedAt ?? null;
  if (input.publishedAt) {
    const parsedDate = parsePublishDate(input.publishedAt);
    if (parsedDate) publishedAt = parsedDate;
  }
  if (input.status === "PUBLISHED" && !publishedAt) publishedAt = new Date();

  const tags = tagNames.map((name, index) => ({
    name,
    slug: payload.tagSlugs[index],
  }));

  const translationData = Object.entries(input.translations)
    .filter(([, value]) => Boolean(value))
    .map(([edition, value]) => ({
      locale: edition,
      title: value!.title,
      summary: value!.summary,
      body: value!.body,
      seoTitle: value!.seoTitle || null,
      seoDescription: value!.seoDescription || null,
    }));

  const tagData = tags.map((tag) => ({
    tag: {
      connectOrCreate: {
        where: { slug: tag.slug },
        create: { slug: tag.slug, name: tag.name },
      },
    },
  }));

  const baseData = {
    slug: input.slug,
    topicId: input.topicId || null,
    coverImage: input.coverImage || null,
    coverCredit: input.coverCredit || null,
    featured: input.featured,
    status: input.status,
    publishedAt,
    demo: false,
  };

  let articleId: string;

  if (existing) {
    const updated = await db.article.update({
      where: { id: existing.id },
      data: {
        ...baseData,
        translations: { deleteMany: {}, create: translationData },
        tags: { deleteMany: {}, create: tagData },
      },
      include: { translations: { select: { locale: true } } },
    });
    articleId = updated.id;
  } else {
    const created = await db.article.create({
      data: {
        ...baseData,
        authorId: user.id,
        translations: { create: translationData },
        tags: { create: tagData },
      },
      include: { translations: { select: { locale: true } } },
    });
    articleId = created.id;
  }

  // Queue the Facebook/Instagram posts as soon as a story goes live. Without
  // Meta credentials the queue records SKIPPED with a clear reason.
  if (input.status === "PUBLISHED") {
    await enqueueSocialPosts(articleId).catch(() => undefined);
    revalidatePath(`/${locale}/admin/social`);
  }

  // Purge caches everywhere this story can appear, in every edition.
  for (const edition of ["en", "ne", "de"] as const) {
    revalidatePath(`/${edition}/news/${input.slug}`);
    revalidatePath(`/${edition}/news`);
    revalidatePath(`/${edition}`);
    revalidatePath(`/${edition}/feed.xml`);
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/news-sitemap.xml");
  revalidatePath(`/${locale}/admin/articles`);
  revalidatePath(`/${locale}/admin/articles/${articleId}`);

  redirect(`/${locale}/admin/articles/${articleId}?saved=1`);
}

export async function deleteArticleAction(formData: FormData) {
  const user = await requireEditor();
  const id = String(formData.get("id") ?? "");
  const rawLocale = formData.get("locale");
  const locale: Locale = isLocale(rawLocale) ? rawLocale : defaultLocale;

  const article = await db.article.findUnique({
    where: { id },
    select: { authorId: true, slug: true },
  });
  if (!article) redirect(`/${locale}/admin/articles`);
  if (user.role !== "ADMIN" && article.authorId !== user.id) {
    throw new Error("FORBIDDEN");
  }

  await db.article.delete({ where: { id } });

  for (const edition of ["en", "ne", "de"] as const) {
    revalidatePath(`/${edition}/news/${article.slug}`);
    revalidatePath(`/${edition}/news`);
    revalidatePath(`/${edition}`);
    revalidatePath(`/${edition}/feed.xml`);
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/news-sitemap.xml");
  revalidatePath(`/${locale}/admin/articles`);
  redirect(`/${locale}/admin/articles`);
}

/**
 * Admin-only batch approval: publish every AI-prepared draft waiting in the
 * desk (the daily 21:45 batch). Mirrors the single-article publish flow —
 * social queueing and cache revalidation per story.
 */
export async function approveAllAiDraftsAction(formData: FormData) {
  await requireAdmin();
  const rawLocale = formData.get("locale");
  const locale: Locale = isLocale(rawLocale) ? rawLocale : defaultLocale;

  const drafts = await db.article.findMany({
    where: { status: "DRAFT", origin: "AI", demo: false },
    select: { id: true, slug: true, publishedAt: true },
    orderBy: { createdAt: "asc" },
  });

  const now = new Date();
  for (const draft of drafts) {
    await db.article.update({
      where: { id: draft.id },
      data: {
        status: "PUBLISHED",
        ...(draft.publishedAt ? {} : { publishedAt: now }),
      },
    });
    await enqueueSocialPosts(draft.id).catch(() => undefined);
    for (const edition of ["en", "ne", "de"] as const) {
      revalidatePath(`/${edition}/news/${draft.slug}`);
      revalidatePath(`/${edition}/news`);
      revalidatePath(`/${edition}`);
      revalidatePath(`/${edition}/feed.xml`);
    }
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/news-sitemap.xml");
  revalidatePath(`/${locale}/admin/articles`);
  redirect(`/${locale}/admin?approved=${drafts.length}`);
}
