/**
 * The wire engine.
 *
 * Pulls public RSS/Atom feeds from trusted outlets, scores each item for
 * relevance to Setu readers (Nepal, Germany, the diaspora, and the beats the
 * desk asked for), stores a short excerpt plus attribution, and turns the best
 * items into English drafts for an editor to verify and translate.
 *
 * Rules kept deliberately conservative:
 * - never store more than a short excerpt (400 characters), always link out;
 * - drafts are clearly marked as wire copy and are not published unless the
 *   source is explicitly configured to auto-publish;
 * - duplicates are removed per feed via the guid/link external id.
 */
import { XMLParser } from "fast-xml-parser";
import type { Source } from "@prisma/client";
import { db } from "@/lib/db";
import { siteUrl } from "@/lib/format";
import { MAX_SLUG_LENGTH, slugify, tagSlug, truncateSlug } from "@/lib/validation";
import { enqueueSocialPosts } from "@/lib/social";

export const WIRE_CATEGORIES = [
  "world",
  "technology",
  "science",
  "sport",
  "accident",
  "conflict",
  "economy",
  "culture",
] as const;

export type WireCategory = (typeof WIRE_CATEGORIES)[number];

export type FeedItem = {
  externalId: string;
  title: string;
  link: string;
  summary: string;
  publishedAt: Date;
  categories: string[];
};

export type EngineResult = {
  startedAt: string;
  sources: number;
  failed: number;
  newItems: number;
  drafted: number;
  published: number;
  draftedToday: number;
  dailyCap: number;
  pruned: number;
  digest: string | null;
  errors: string[];
};

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
  parseTagValue: false,
  parseAttributeValue: false,
  processEntities: true,
});

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  return value === undefined || value === null ? [] : [value];
}

function text(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  const record = asRecord(value);
  if (typeof record["#text"] === "string") return record["#text"];
  if (typeof record["#cdata"] === "string") return record["#cdata"];
  if (typeof record["@_href"] === "string") return record["@_href"];
  return "";
}

function decodeEntities(value: string) {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'");
}

function clean(value: string, limit = 400) {
  const stripped = decodeEntities(value.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  if (stripped.length <= limit) return stripped;
  return `${stripped.slice(0, limit).trimEnd()}…`;
}

function safeDate(value: unknown): Date | null {
  const raw = text(value).trim();
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

function atomLink(entry: Record<string, unknown>) {
  const links = asArray(entry.link).map(asRecord);
  const alternate =
    links.find((link) => !link["@_rel"] || link["@_rel"] === "alternate") ?? links[0];
  return text(alternate);
}

function parseFeed(xml: string): FeedItem[] {
  const data = asRecord(parser.parse(xml) as unknown);
  const items: FeedItem[] = [];

  const rss = asRecord(data.rss);
  const rdf = asRecord(data["rdf:RDF"]);
  const atom = asRecord(data.feed);

  const rawEntries = rss.channel
    ? asArray(asRecord(rss.channel).item)
    : rdf.item
      ? asArray(rdf.item)
      : atom.entry
        ? asArray(atom.entry)
        : [];

  for (const raw of rawEntries) {
    const entry = asRecord(raw);
    const title = clean(text(entry.title), 220);
    const link = text(entry.link).trim() || atomLink(entry);
    if (!title || !/^https?:\/\//i.test(link)) continue;

    const guid =
      text(entry.guid) || text(entry.id) || text(entry["@_about"]) || link;
    const publishedAt =
      safeDate(entry.pubDate) ||
      safeDate(entry.published) ||
      safeDate(entry.updated) ||
      safeDate(entry["dc:date"]) ||
      safeDate(entry.date) ||
      new Date();

    const summary = clean(
      text(entry.description) ||
        text(entry.summary) ||
        text(entry["content:encoded"]) ||
        text(entry.content),
      400,
    );

    const categories = asArray(entry.category)
      .map((category) => clean(text(category), 60))
      .filter(Boolean);

    items.push({
      externalId: guid.slice(0, 500),
      title,
      link,
      summary,
      publishedAt,
      categories,
    });
  }

  return items;
}

const CATEGORY_WEIGHT: Record<string, number> = {
  conflict: 14,
  accident: 12,
  economy: 10,
  technology: 8,
  science: 7,
  culture: 6,
  sport: 5,
  world: 4,
};

const NEPAL_TERMS = [
  "nepal",
  "kathmandu",
  "pokhara",
  "lalitpur",
  "bhaktapur",
  "nepali",
  "himalaya",
  "everest",
  "madhes",
  "terai",
  "devanagari",
  "dashain",
  "tihar",
  "losar",
  "rupee",
];

const GERMANY_TERMS = ["germany", "german", "berlin", "munich", "frankfurt", "hamburg", "deutschland"];

const DIASPORA_TERMS = [
  "diaspora",
  "migrant",
  "migration",
  "immigrant",
  "remittance",
  "work visa",
  "blue card",
  "asylum",
  "foreign worker",
  "skilled worker",
];

const READER_TERMS = [
  "fuel",
  "petrol",
  "diesel",
  "price",
  "inflation",
  "earthquake",
  "landslide",
  "flood",
  "monsoon",
  "avalanche",
  "airport",
  "strike",
  "protest",
  "ai",
  "artificial intelligence",
  "climate",
];

export function scoreItem(
  item: Pick<FeedItem, "title" | "summary" | "categories" | "publishedAt">,
  category: string,
  now = new Date(),
) {
  const haystack = `${item.title} ${item.summary} ${item.categories.join(" ")}`.toLowerCase();
  let score = 18;

  if (NEPAL_TERMS.some((term) => haystack.includes(term))) score += 42;
  if (GERMANY_TERMS.some((term) => haystack.includes(term))) score += 22;
  if (DIASPORA_TERMS.some((term) => haystack.includes(term))) score += 20;
  if (READER_TERMS.some((term) => haystack.includes(term))) score += 8;

  score += CATEGORY_WEIGHT[category] ?? 3;

  const hours = Math.max(0, (now.getTime() - item.publishedAt.getTime()) / 3_600_000);
  if (hours <= 6) score += 16;
  else if (hours <= 24) score += 11;
  else if (hours <= 48) score += 6;
  else if (hours > 96) score -= 12;

  return Math.max(0, Math.min(100, Math.round(score)));
}

async function topicIdsBySlug() {
  const topics = await db.topic.findMany({ select: { id: true, slug: true } });
  return new Map<string, string>(topics.map((topic) => [topic.slug, topic.id] as const));
}

function topicFor(category: string, haystack: string, topics: Map<string, string>) {
  // Desk categories from the feed itself win first — a TechCrunch/Ars
  // Technica item is a technology story even when it mentions Nepal.
  if (category === "technology" && topics.has("technology")) return topics.get("technology") ?? null;
  if (category === "science" && topics.has("science")) return topics.get("science") ?? null;
  if (category === "sport" && topics.has("sport")) return topics.get("sport") ?? null;
  if (category === "economy" && topics.has("business")) return topics.get("business") ?? null;
  if (category === "culture" && topics.has("culture")) return topics.get("culture") ?? null;
  if (NEPAL_TERMS.some((term) => haystack.includes(term)) && topics.has("nepal")) {
    return topics.get("nepal") ?? null;
  }
  if (GERMANY_TERMS.some((term) => haystack.includes(term)) && topics.has("germany")) {
    return topics.get("germany") ?? null;
  }
  if (DIASPORA_TERMS.some((term) => haystack.includes(term)) && topics.has("diaspora")) {
    return topics.get("diaspora") ?? null;
  }
  if (category === "conflict" && topics.has("politics")) return topics.get("politics") ?? null;
  return null;
}

function whyItMatters(category: string) {
  switch (category) {
    case "technology":
      return "Technology stories shape how Nepali families work, send money home and stay in touch across borders.";
    case "science":
      return "Science and climate reporting matters directly in the Himalaya, where warming and monsoon shifts are already changing daily life.";
    case "sport":
      return "Sport is one of the ways the Nepali diaspora stays connected — and one of the ways Nepal is seen abroad.";
    case "accident":
      return "Safety and disaster news travels fast between Nepal and the diaspora; verified details matter more than speed.";
    case "conflict":
      return "Conflict and displacement often decide whether families in Nepal and Germany can travel, work or reunite.";
    case "economy":
      return "Prices, jobs and remittances link household budgets in Kathmandu directly to the German and global economy.";
    case "culture":
      return "Culture is how families carry Nepal across borders — and how the next generation learns where it comes from.";
    default:
      return "Setu readers live between Nepal, Germany and the wider world; this story may affect families in both places.";
  }
}

async function fetchSource(source: Source): Promise<{ items: FeedItem[]; newItems: number }> {
  const response = await fetch(source.url, {
    headers: {
      "user-agent": `SetuBot/1.0 (+${siteUrl()})`,
      accept:
        "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5",
    },
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const xml = await response.text();
  if (xml.length > 5_000_000) throw new Error("Feed is too large");

  const parsed = parseFeed(xml);
  const now = new Date();
  const fresh = parsed.filter(
    (item) =>
      now.getTime() - item.publishedAt.getTime() <= 7 * 24 * 3_600_000 &&
      item.publishedAt.getTime() <= now.getTime() + 3_600_000,
  );

  const category = WIRE_CATEGORIES.includes(source.category as WireCategory)
    ? source.category
    : "world";

  const existing = await db.wireItem.findMany({
    where: {
      sourceId: source.id,
      externalId: { in: fresh.map((item) => item.externalId) },
    },
    select: { externalId: true },
  });
  const known = new Set(existing.map((row) => row.externalId));
  const newOnes = fresh.filter((item) => !known.has(item.externalId));

  if (newOnes.length > 0) {
    await db.wireItem.createMany({
      data: newOnes.map((item) => ({
        sourceId: source.id,
        externalId: item.externalId,
        title: item.title,
        link: item.link,
        summary: item.summary || null,
        category,
        language: source.language || "en",
        score: scoreItem(item, category, now),
        publishedAt: item.publishedAt,
        status: "NEW",
      })),
      skipDuplicates: true,
    });
  }

  await db.source.update({
    where: { id: source.id },
    data: { lastFetchedAt: new Date(), lastError: null },
  });

  return { items: fresh, newItems: newOnes.length };
}

export async function draftArticleFromItem(
  itemId: string,
  options: { autoPublish?: boolean } = {},
): Promise<{ articleId: string; slug: string; published: boolean } | null> {
  const item = await db.wireItem.findUnique({ where: { id: itemId }, include: { source: true } });
  if (!item || item.articleId || item.status !== "NEW") return null;

  const topics = await topicIdsBySlug();
  const haystack = `${item.title} ${item.summary ?? ""}`.toLowerCase();
  const published = Boolean(options.autoPublish) && item.score >= 75;

  // Keep the whole slug (headline + uniqueness suffix) within MAX_SLUG_LENGTH.
  const suffix = item.id.slice(-6);
  const baseSlug = truncateSlug(
    slugify(item.title).replace(/^story-/, "wire-"),
    MAX_SLUG_LENGTH - suffix.length - 1,
  );
  const slug = `${baseSlug || "wire"}-${suffix}`;

  const author = await db.user.findFirst({
    where: { role: { in: ["EDITOR", "ADMIN"] } },
    orderBy: { role: "asc" },
    select: { id: true },
  });
  if (!author) return null;

  const summary = (item.summary || item.title).slice(0, 300);
  const bodyParts = [
    item.summary ||
      "The source feed did not include a summary. Open the original report for the full details.",
    "",
    "## Why it matters",
    "",
    whyItMatters(item.category),
    "",
    `**Source:** [${item.source.name}](${item.link})`,
    "",
    "*Automatically drafted from a public feed. The Setu desk verifies the facts, adds context and translates this story before publication.*",
  ];

  const article = await db.article.create({
    data: {
      slug,
      topicId: topicFor(item.category, haystack, topics),
      authorId: author.id,
      status: published ? "PUBLISHED" : "DRAFT",
      origin: "WIRE",
      publishedAt: published ? new Date() : null,
      translations: {
        create: {
          locale: "en",
          title: item.title.slice(0, 200),
          summary,
          body: bodyParts.join("\n"),
        },
      },
      tags: {
        create: [
          { tag: { connectOrCreate: { where: { slug: tagSlug("Wire") }, create: { slug: tagSlug("Wire"), name: "Wire" } } } },
          {
            tag: {
              connectOrCreate: {
                where: { slug: tagSlug(item.category) },
                create: { slug: tagSlug(item.category), name: item.category },
              },
            },
          },
        ],
      },
    },
    select: { id: true, slug: true },
  });

  await db.wireItem.update({
    where: { id: item.id },
    data: { status: "DRAFTED", articleId: article.id },
  });

  if (published) {
    await enqueueSocialPosts(article.id).catch(() => undefined);
  }

  return { articleId: article.id, slug: article.slug, published };
}

export async function createDailyDigest(): Promise<string | null> {
  const now = new Date();
  const dateKey = now.toISOString().slice(0, 10);
  const slug = `daily-brief-${dateKey}`;

  const existing = await db.article.findUnique({ where: { slug }, select: { id: true } });
  if (existing) return null;

  const items = await db.wireItem.findMany({
    where: {
      status: { in: ["NEW", "DRAFTED"] },
      publishedAt: { gte: new Date(now.getTime() - 24 * 3_600_000) },
      score: { gte: 35 },
    },
    orderBy: [{ score: "desc" }, { publishedAt: "desc" }],
    take: 10,
    include: { source: { select: { name: true } } },
  });

  if (items.length < 4) return null;

  const groups = new Map<string, typeof items>();
  for (const item of items) {
    const list = groups.get(item.category) ?? [];
    list.push(item);
    groups.set(item.category, list);
  }

  const lines = [
    "The stories shaping Nepal, Germany and the world today, assembled from public wire feeds.",
    "",
  ];

  for (const [category, entries] of groups) {
    lines.push(`## ${category.charAt(0).toUpperCase()}${category.slice(1)}`, "");
    for (const entry of entries.slice(0, 3)) {
      const time = entry.publishedAt.toISOString().slice(11, 16);
      lines.push(
        `- **[${entry.title}](${entry.link})** — ${entry.source.name} · ${time} UTC`,
      );
    }
    lines.push("");
  }

  lines.push(
    "*This brief is generated automatically from public RSS feeds. An editor checks the links and verifies each item before publication.*",
  );

  const dateLabel = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(now);

  const author = await db.user.findFirst({
    where: { role: { in: ["EDITOR", "ADMIN"] } },
    orderBy: { role: "asc" },
    select: { id: true },
  });
  if (!author) return null;

  await db.article.create({
    data: {
      slug,
      authorId: author.id,
      status: "DRAFT",
      origin: "WIRE",
      translations: {
        create: {
          locale: "en",
          title: `The Daily Brief — ${dateLabel}`,
          summary:
            "A short, attributed round-up of the day’s most relevant stories for readers between Kathmandu and Berlin.",
          body: lines.join("\n"),
        },
      },
      tags: {
        create: [
          {
            tag: {
              connectOrCreate: {
                where: { slug: tagSlug("Daily Brief") },
                create: { slug: tagSlug("Daily Brief"), name: "Daily Brief" },
              },
            },
          },
        ],
      },
    },
  });

  return slug;
}

/**
 * Spreads the draft budget across beats so one busy feed cannot fill the whole
 * desk queue. Candidates arrive sorted by score; each round takes the next
 * unused item from a category until the per-category cap or the budget is hit.
 */
export function pickDiverseCandidates<T extends { category: string }>(
  candidates: T[],
  maxDrafts: number,
  perCategory = 2,
): T[] {
  const buckets = new Map<string, T[]>();
  for (const candidate of candidates) {
    const list = buckets.get(candidate.category) ?? [];
    list.push(candidate);
    buckets.set(candidate.category, list);
  }

  const picked: T[] = [];
  const used = new Map<string, number>();
  while (picked.length < maxDrafts) {
    let added = false;
    for (const [category, list] of buckets) {
      const taken = used.get(category) ?? 0;
      if (taken >= perCategory) continue;
      const next = list[taken];
      if (!next) continue;
      picked.push(next);
      used.set(category, taken + 1);
      added = true;
      if (picked.length >= maxDrafts) break;
    }
    if (!added) break;
  }
  return picked;
}

export async function runWireEngine(
  options: {
    draft?: boolean;
    digest?: boolean;
    maxDrafts?: number;
    dailyCap?: number;
    now?: Date;
  } = {},
): Promise<EngineResult> {
  const { draft = true, digest = true, maxDrafts = 6, dailyCap = 12, now = new Date() } = options;
  const result: EngineResult = {
    startedAt: now.toISOString(),
    sources: 0,
    failed: 0,
    newItems: 0,
    drafted: 0,
    published: 0,
    draftedToday: 0,
    dailyCap,
    pruned: 0,
    digest: null,
    errors: [],
  };

  const sources = await db.source.findMany({ where: { enabled: true } });
  result.sources = sources.length;

  const fetched = await Promise.allSettled(
    sources.map(async (source) => {
      try {
        return { source, ...(await fetchSource(source)) };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        await db.source
          .update({ where: { id: source.id }, data: { lastError: message.slice(0, 300) } })
          .catch(() => undefined);
        throw new Error(`${source.name}: ${message}`);
      }
    }),
  );

  const autoPublishSources = new Set<string>();

  for (const outcome of fetched) {
    if (outcome.status === "fulfilled") {
      result.newItems += outcome.value.newItems;
      if (outcome.value.source.autoPublish) autoPublishSources.add(outcome.value.source.id);
    } else {
      result.failed += 1;
      result.errors.push(outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason));
    }
  }

  if (draft) {
    const startOfDay = new Date(now);
    startOfDay.setUTCHours(0, 0, 0, 0);
    const draftedToday = await db.article.count({
      where: {
        origin: "WIRE",
        createdAt: { gte: startOfDay },
        NOT: { slug: { startsWith: "daily-brief-" } },
      },
    });
    result.draftedToday = draftedToday;

    // The engine runs hourly; a per-run budget plus a daily cap keeps the desk
    // queue readable (and leaves room for breaking news later in the day).
    const budget = Math.max(0, Math.min(maxDrafts, dailyCap - draftedToday));

    if (budget > 0) {
      const pool = await db.wireItem.findMany({
        where: {
          status: "NEW",
          score: { gte: 45 },
          publishedAt: { gte: new Date(now.getTime() - 72 * 3_600_000) },
          source: { enabled: true, autoDraft: true },
        },
        orderBy: [{ score: "desc" }, { publishedAt: "desc" }],
        take: Math.max(budget * 10, 40),
        select: { id: true, sourceId: true, category: true },
      });

      for (const candidate of pickDiverseCandidates(pool, budget)) {
        const created = await draftArticleFromItem(candidate.id, {
          autoPublish: autoPublishSources.has(candidate.sourceId),
        }).catch(() => null);
        if (created) {
          result.drafted += 1;
          if (created.published) result.published += 1;
        }
      }
    }

    result.draftedToday = draftedToday + result.drafted;
  }

  // Excerpts are cheap but unbounded; expired NEW rows can never be drafted
  // (freshness window above) or used by the daily brief (24h), so drop them.
  const pruned = await db.wireItem
    .deleteMany({
      where: {
        status: "NEW",
        publishedAt: { lt: new Date(now.getTime() - 14 * 24 * 3_600_000) },
      },
    })
    .catch(() => null);
  result.pruned = pruned?.count ?? 0;

  if (digest) {
    result.digest = await createDailyDigest().catch(() => null);
  }

  return result;
}

/** Used by the admin wire screen to preview what the engine would pick. */
export async function getWireStats() {
  const [sources, newItems, drafted, ignored, latestItems, pendingSocial] = await Promise.all([
    db.source.count(),
    db.wireItem.count({ where: { status: "NEW" } }),
    db.wireItem.count({ where: { status: "DRAFTED" } }),
    db.wireItem.count({ where: { status: "IGNORED" } }),
    db.wireItem.findMany({
      orderBy: { publishedAt: "desc" },
      take: 30,
      include: { source: { select: { name: true } }, article: { select: { id: true, slug: true, status: true } } },
    }),
    db.socialPost.count({ where: { status: "PENDING" } }),
  ]);

  return { sources, newItems, drafted, ignored, latestItems, pendingSocial };
}
