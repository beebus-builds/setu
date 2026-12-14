/**
 * Social publishing to a Facebook Page and an Instagram Business account via
 * the Meta Graph API.
 *
 * Nothing is posted unless the environment variables below are configured:
 *   FACEBOOK_PAGE_ID, FACEBOOK_PAGE_ACCESS_TOKEN,
 *   INSTAGRAM_BUSINESS_ACCOUNT_ID (optional META_GRAPH_VERSION)
 *
 * Every attempt is recorded in `SocialPost`, so the newsroom can see exactly
 * what was sent, retry a failure, or skip a story. Without credentials the queue
 * is marked SKIPPED with a clear reason instead of silently pretending to post.
 */
import type { SocialPost } from "@prisma/client";
import { db } from "@/lib/db";
import { absoluteUrl, siteUrl } from "@/lib/format";
import { toPlainText } from "@/lib/markdown";

export type SocialPlatform = "facebook" | "instagram";

const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v21.0";

export function socialConfig() {
  const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN || "";
  return {
    facebook: {
      configured: Boolean(process.env.FACEBOOK_PAGE_ID && token),
      pageId: process.env.FACEBOOK_PAGE_ID || "",
    },
    instagram: {
      configured: Boolean(process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID && token),
      accountId: process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || "",
    },
  };
}

type ArticleForSocial = {
  slug: string;
  coverImage: string | null;
  translations: { locale: string; title: string; summary: string }[];
};

export function buildSocialMessage(article: ArticleForSocial) {
  const english = article.translations.find((translation) => translation.locale === "en");
  const nepali = article.translations.find((translation) => translation.locale === "ne");
  const primary = english ?? article.translations[0];
  if (!primary) return "";

  const url = absoluteUrl(`/en/news/${article.slug}`);
  const summary = toPlainText(primary.summary || "", 240);
  const lines = [`${primary.title}`, "", summary];
  if (nepali && nepali.title !== primary.title) {
    lines.push("", nepali.title);
  }
  lines.push("", url, "", "#Nepal #Germany #NepaliDiaspora #SetuNews");
  return lines.join("\n").slice(0, 2200);
}

export async function enqueueSocialPosts(articleId: string) {
  const article = await db.article.findUnique({
    where: { id: articleId },
    select: {
      slug: true,
      coverImage: true,
      translations: { select: { locale: true, title: true, summary: true } },
    },
  });
  if (!article || article.translations.length === 0) return [];

  const message = buildSocialMessage(article);
  const platforms: SocialPlatform[] = ["facebook", "instagram"];
  const created: SocialPost[] = [];

  for (const platform of platforms) {
    const existing = await db.socialPost.findFirst({
      where: { articleId, platform },
      select: { id: true, status: true },
    });

    // Never create a second row for the same story and platform. A skipped or
    // failed attempt is re-armed in place (with the latest copy), while pending
    // and already-posted rows are left alone so edits cannot double-post.
    if (!existing) {
      created.push(
        await db.socialPost.create({
          data: { articleId, platform, status: "PENDING", message },
        }),
      );
    } else if (existing.status === "SKIPPED" || existing.status === "FAILED") {
      created.push(
        await db.socialPost.update({
          where: { id: existing.id },
          data: { status: "PENDING", message, error: null, remoteId: null, postedAt: null },
        }),
      );
    }
  }

  return created;
}

function graphError(json: unknown, status: number) {
  const record = json && typeof json === "object" ? (json as Record<string, unknown>) : {};
  const error = record.error && typeof record.error === "object" ? (record.error as Record<string, unknown>) : {};
  const message = typeof error.message === "string" ? error.message : `Meta Graph API responded ${status}`;
  return message;
}

async function graphRequest(
  path: string,
  params: Record<string, string>,
  token: string,
): Promise<{ id?: string }> {
  const body = new URLSearchParams({ ...params, access_token: token });
  const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${path}`, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(25_000),
    cache: "no-store",
  });

  const json = (await response.json().catch(() => ({}))) as { id?: string; error?: unknown };
  if (!response.ok || json.error) throw new Error(graphError(json, response.status));
  return json;
}

async function deliver(post: SocialPost): Promise<{ remoteId?: string }> {
  const config = socialConfig();
  const token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN || "";

  if (post.platform === "facebook") {
    if (!config.facebook.configured) {
      throw new SkipError(
        "Facebook is not connected. Set FACEBOOK_PAGE_ID and FACEBOOK_PAGE_ACCESS_TOKEN.",
      );
    }
    const article = post.articleId
      ? await db.article.findUnique({
          where: { id: post.articleId },
          select: { slug: true },
        })
      : null;
    const link = article ? absoluteUrl(`/en/news/${article.slug}`) : siteUrl();
    const result = await graphRequest(
      `${config.facebook.pageId}/feed`,
      { message: post.message ?? "", link },
      token,
    );
    return { remoteId: result.id };
  }

  if (post.platform === "instagram") {
    if (!config.instagram.configured) {
      throw new SkipError(
        "Instagram is not connected. Set INSTAGRAM_BUSINESS_ACCOUNT_ID and FACEBOOK_PAGE_ACCESS_TOKEN.",
      );
    }
    const article = post.articleId
      ? await db.article.findUnique({
          where: { id: post.articleId },
          select: { coverImage: true },
        })
      : null;

    if (!article?.coverImage) {
      throw new SkipError(
        "Instagram needs an image. Add a cover image to this story, then retry.",
      );
    }

    const imageUrl = absoluteUrl(article.coverImage);
    const container = await graphRequest(
      `${config.instagram.accountId}/media`,
      { image_url: imageUrl, caption: post.message ?? "" },
      token,
    );
    if (!container.id) throw new Error("Instagram did not return a media container id");

    const published = await graphRequest(
      `${config.instagram.accountId}/media_publish`,
      { creation_id: container.id },
      token,
    );
    return { remoteId: published.id ?? container.id };
  }

  throw new SkipError(`Unknown platform: ${post.platform}`);
}

class SkipError extends Error {}

export async function publishSocialPost(postId: string): Promise<SocialPost | null> {
  const post = await db.socialPost.findUnique({ where: { id: postId } });
  if (!post) return null;
  if (post.status === "POSTED") return post;

  try {
    const { remoteId } = await deliver(post);
    return db.socialPost.update({
      where: { id: post.id },
      data: { status: "POSTED", remoteId, error: null, postedAt: new Date() },
    });
  } catch (error) {
    const skipped = error instanceof SkipError;
    return db.socialPost.update({
      where: { id: post.id },
      data: {
        status: skipped ? "SKIPPED" : "FAILED",
        error: (error instanceof Error ? error.message : "Unknown error").slice(0, 500),
      },
    });
  }
}

export async function processSocialQueue(limit = 10) {
  const queue = await db.socialPost.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    take: limit,
    select: { id: true },
  });

  let posted = 0;
  let failed = 0;
  let skipped = 0;

  for (const row of queue) {
    const result = await publishSocialPost(row.id);
    if (result?.status === "POSTED") posted += 1;
    else if (result?.status === "FAILED") failed += 1;
    else if (result?.status === "SKIPPED") skipped += 1;
  }

  return { processed: queue.length, posted, failed, skipped };
}

export async function getSocialQueue() {
  const [queue, recent, pending, posted, failed] = await Promise.all([
    db.socialPost.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        article: {
          select: {
            id: true,
            slug: true,
            translations: { where: { locale: "en" }, select: { title: true } },
          },
        },
      },
    }),
    db.article.findMany({
      where: { status: "PUBLISHED", demo: false, publishedAt: { lte: new Date() } },
      orderBy: { publishedAt: "desc" },
      take: 5,
      select: {
        id: true,
        slug: true,
        translations: { where: { locale: "en" }, select: { title: true }, take: 1 },
        socialPosts: { select: { platform: true, status: true } },
      },
    }),
    db.socialPost.count({ where: { status: "PENDING" } }),
    db.socialPost.count({ where: { status: "POSTED" } }),
    db.socialPost.count({ where: { status: "FAILED" } }),
  ]);

  return { queue, recent, pending, posted, failed, config: socialConfig() };
}
