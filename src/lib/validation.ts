import { z } from "zod";
import { locales } from "@/lib/i18n";

export const emailSchema = z
  .string()
  .trim()
  .min(3)
  .max(254)
  .email("Enter a valid email address")
  .transform((value) => value.toLowerCase());

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be 72 characters or fewer"); // bcrypt input limit

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200),
});

export const localePreferenceSchema = z.object({
  locale: z.enum(locales),
});

export const commentSchema = z.object({
  articleId: z.string().min(1),
  parentId: z.string().min(1).optional().nullable(),
  body: z
    .string()
    .trim()
    .min(2, "Comment is too short")
    .max(2000, "Comment is too long (2000 characters max)"),
});

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens");

const translationSchema = z.object({
  title: z.string().trim().min(3, "Title is too short").max(200),
  summary: z.string().trim().min(10, "Summary is too short").max(500),
  body: z.string().trim().min(40, "Body is too short").max(60000),
  seoTitle: z.string().trim().max(200).optional().or(z.literal("")),
  seoDescription: z.string().trim().max(320).optional().or(z.literal("")),
});

export const articleInputSchema = z.object({
  id: z.string().optional(),
  slug: slugSchema,
  topicId: z.string().optional().nullable(),
  // Accepts a served path/URL, or an inline data URI when the host has no
  // writable upload directory (resized covers stay well under this cap).
  coverImage: z.string().trim().max(3_000_000).optional().or(z.literal("")),
  coverCredit: z.string().trim().max(200).optional().or(z.literal("")),
  featured: z.boolean().default(false),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  publishedAt: z.string().optional().or(z.literal("")),
  tagSlugs: z.array(z.string().trim().min(1).max(60)).max(8).default([]),
  translations: z.object({
    en: translationSchema,
    ne: translationSchema.optional(),
    de: translationSchema.optional(),
  }),
});

export type ArticleInput = z.infer<typeof articleInputSchema>;

export const topicInputSchema = z.object({
  slug: slugSchema,
  nameEn: z.string().trim().min(2).max(80),
  nameNe: z.string().trim().min(2).max(80),
  nameDe: z.string().trim().min(2).max(80),
  blurbEn: z.string().trim().max(240).optional().or(z.literal("")),
  blurbNe: z.string().trim().max(240).optional().or(z.literal("")),
  blurbDe: z.string().trim().max(240).optional().or(z.literal("")),
});

export function firstError(error: z.ZodError) {
  const issue = error.issues[0];
  return issue?.message ?? "Please check the form and try again.";
}

/** Max length for auto-generated news slugs. Deliberately short: keep the
 *  key words of the headline and drop the rest. Manual slugs in the editor
 *  can still be longer (slugSchema allows up to 120) so existing posts and
 *  deliberate choices are never broken by this cap. */
export const MAX_SLUG_LENGTH = 40;

/**
 * Shorten a slug to `maxLength` characters, preferring a word boundary so
 * the result never ends mid-word or with a trailing hyphen. Falls back to a
 * hard cut only when a single long word would otherwise leave the slug
 * nearly empty.
 */
export function truncateSlug(slug: string, maxLength: number = MAX_SLUG_LENGTH) {
  const clean = slug.replace(/^-+|-+$/g, "");
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength);
  // Word ends exactly at the limit (next char is the separator): keep it all.
  if (clean[maxLength] === "-") return cut.replace(/-+$/g, "");
  const lastHyphen = cut.lastIndexOf("-");
  const truncated = lastHyphen >= Math.floor(maxLength / 2) ? cut.slice(0, lastHyphen) : cut;
  return truncated.replace(/-+$/g, "");
}

/** Turn a headline into a short URL slug that works for Latin and Devanagari input. */
export function slugify(value: string, maxLength: number = MAX_SLUG_LENGTH) {
  const ascii = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9\u0900-\u097F]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (ascii && /^[a-z0-9-]+$/.test(ascii)) return truncateSlug(ascii, maxLength);
  // Fall back to a stable, readable prefix for non-Latin-only titles.
  return `story-${Date.now().toString(36)}`;
}

/**
 * Deterministic slug for tags. Latin names become readable slugs; Devanagari
 * names become a stable hex tag so re-saving an article does not create
 * duplicate tags.
 */
export function tagSlug(name: string) {
  const slug = slugify(name);
  if (!slug.startsWith("story-")) return slug;
  const hex = Buffer.from(name, "utf8").toString("hex").slice(0, 48);
  return `tag-${hex}`;
}

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date");

export const calendarEventSchema = z.object({
  date: dateKeySchema,
  endDate: dateKeySchema.optional().or(z.literal("")),
  region: z.enum(["NP", "DE", "INTL"]),
  kind: z.enum(["HOLIDAY", "FESTIVAL", "OBSERVANCE", "COMMUNITY"]).default("COMMUNITY"),
  titleEn: z.string().trim().min(2, "Add an English title").max(120),
  titleNe: z.string().trim().min(2, "Add a Nepali title").max(120),
  titleDe: z.string().trim().min(2, "Add a German title").max(120),
  noteEn: z.string().trim().max(240).optional().or(z.literal("")),
  noteNe: z.string().trim().max(240).optional().or(z.literal("")),
  noteDe: z.string().trim().max(240).optional().or(z.literal("")),
  source: z.string().trim().max(200).optional().or(z.literal("")),
});

export const communityEventSchema = z.object({
  date: dateKeySchema,
  region: z.enum(["NP", "DE", "INTL"]),
  kind: z.enum(["FESTIVAL", "COMMUNITY", "OBSERVANCE"]).default("COMMUNITY"),
  title: z.string().trim().min(4, "Add a title for the event").max(120),
  note: z.string().trim().max(240).optional().or(z.literal("")),
});

export const pricePointSchema = z.object({
  metric: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  label: z.string().trim().min(2, "Add a label").max(80),
  unit: z.string().trim().min(1).max(20),
  currency: z.string().trim().min(3).max(6).transform((value) => value.toUpperCase()),
  region: z.enum(["NP", "DE", "INTL"]),
  value: z.coerce.number().finite().positive("Enter a positive value").max(1_000_000_000),
  recordedAt: dateKeySchema,
  source: z.string().trim().max(200).optional().or(z.literal("")),
});

export const sourceInputSchema = z.object({
  name: z.string().trim().min(2, "Add a source name").max(80),
  url: z.string().trim().url("Enter the RSS/Atom feed URL"),
  siteUrl: z.string().trim().url("Enter the site URL").optional().or(z.literal("")),
  category: z.enum([
    "world",
    "technology",
    "science",
    "sport",
    "accident",
    "conflict",
    "economy",
    "culture",
  ]),
  language: z.enum(["en", "ne", "de"]).default("en"),
  autoDraft: z.boolean().default(true),
  autoPublish: z.boolean().default(false),
});
