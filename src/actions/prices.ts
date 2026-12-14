"use server";

import { revalidatePath } from "next/cache";
import { requireEditor } from "@/lib/auth";
import { db } from "@/lib/db";
import { firstError, pricePointSchema, tagSlug } from "@/lib/validation";

export type PriceFormState = { error?: string; ok?: boolean; message?: string } | null;

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

const regionNames: Record<string, string> = {
  NP: "Nepal",
  DE: "Germany",
  INTL: "international markets",
};

async function createPriceDraft(input: {
  metric: string;
  label: string;
  unit: string;
  currency: string;
  region: string;
  value: number;
  previous: number;
  recordedAt: Date;
  source: string | null;
  authorId: string;
}) {
  const change = input.value - input.previous;
  const percent = input.previous === 0 ? 0 : (change / input.previous) * 100;
  const direction = change >= 0 ? "rises" : "falls";
  const percentLabel = Math.abs(percent).toFixed(1);
  const dateKey = input.recordedAt.toISOString().slice(0, 10);
  const slug = `price-watch-${input.metric}-${dateKey}`;

  const existing = await db.article.findUnique({ where: { slug }, select: { id: true } });
  if (existing) return null;

  const title = `${input.label} ${direction} ${percentLabel}% in ${regionNames[input.region] ?? input.region}`;
  const summary = `${input.label} moved from ${input.previous} to ${input.value} ${input.currency} between the last two readings — a change of ${change >= 0 ? "+" : "−"}${Math.abs(change).toFixed(2)} ${input.currency} (${change >= 0 ? "+" : "−"}${percentLabel}%).`;

  const body = [
    `The latest price reading for **${input.label}** in ${regionNames[input.region] ?? input.region} is **${input.value} ${input.currency} per ${input.unit}**, compared with ${input.previous} ${input.currency} in the previous reading.`,
    "",
    "## What changed",
    "",
    `- Previous reading: ${input.previous} ${input.currency}`,
    `- Latest reading: ${input.value} ${input.currency}`,
    `- Change: ${change >= 0 ? "+" : "−"}${Math.abs(change).toFixed(2)} ${input.currency} (${change >= 0 ? "+" : "−"}${percentLabel}%)`,
    `- Recorded: ${input.recordedAt.toISOString().slice(0, 10)}`,
    ...(input.source ? [`- Source: ${input.source}`] : []),
    "",
    "## Why it matters",
    "",
    "Fuel and exchange-rate movements feed directly into household budgets, transport costs and the amount a family in Nepal receives from wages earned in Germany. Setu tracks the readings so readers can see the direction of travel, not just a single headline number.",
    "",
    "*This draft was generated automatically from the newsroom price log. An editor verifies the figures, adds context and translates it before publication.*",
  ].join("\n");

  const article = await db.article.create({
    data: {
      slug,
      authorId: input.authorId,
      status: "DRAFT",
      origin: "AI",
      translations: {
        create: {
          locale: "en",
          title: title.slice(0, 200),
          summary: summary.slice(0, 400),
          body,
        },
      },
      tags: {
        create: [
          {
            tag: {
              connectOrCreate: {
                where: { slug: tagSlug("Price Watch") },
                create: { slug: tagSlug("Price Watch"), name: "Price Watch" },
              },
            },
          },
          {
            tag: {
              connectOrCreate: {
                where: { slug: tagSlug(regionNames[input.region] ?? input.region) },
                create: {
                  slug: tagSlug(regionNames[input.region] ?? input.region),
                  name: regionNames[input.region] ?? input.region,
                },
              },
            },
          },
        ],
      },
    },
    select: { id: true, slug: true },
  });

  return article;
}

export async function addPricePointAction(
  _prev: PriceFormState,
  formData: FormData,
): Promise<PriceFormState> {
  let user;
  try {
    user = await requireEditor();
  } catch {
    return { error: "Only editors can add price readings." };
  }

  const parsed = pricePointSchema.safeParse({
    metric: str(formData, "metric"),
    label: str(formData, "label"),
    unit: str(formData, "unit"),
    currency: str(formData, "currency"),
    region: str(formData, "region"),
    value: str(formData, "value"),
    recordedAt: str(formData, "recordedAt"),
    source: str(formData, "source"),
  });

  if (!parsed.success) return { error: firstError(parsed.error) };
  const input = parsed.data;
  const recordedAt = new Date(`${input.recordedAt}T00:00:00.000Z`);

  const previous = await db.pricePoint.findFirst({
    where: { metric: input.metric },
    orderBy: { recordedAt: "desc" },
  });

  try {
    await db.pricePoint.create({
      data: {
        metric: input.metric,
        label: input.label,
        unit: input.unit,
        currency: input.currency,
        region: input.region,
        value: input.value,
        recordedAt,
        source: input.source || null,
      },
    });
  } catch {
    return { error: "There is already a reading for this metric on that date." };
  }

  let message = "Reading saved.";
  if (previous && previous.value !== 0) {
    const change = ((input.value - previous.value) / previous.value) * 100;
    if (Math.abs(change) >= 3) {
      const draft = await createPriceDraft({
        ...input,
        previous: previous.value,
        recordedAt,
        source: input.source || null,
        authorId: user.id,
      }).catch(() => null);
      if (draft) {
        message = `Reading saved. A draft news story was created because the price moved ${Math.abs(change).toFixed(1)}%.`;
      }
    }
  }

  revalidatePath("/[locale]/prices", "page");
  revalidatePath("/[locale]/admin/prices", "page");
  revalidatePath("/[locale]/admin/articles", "page");
  revalidatePath("/[locale]", "page");
  revalidatePath("/sitemap.xml");

  return { ok: true, message };
}

export async function deletePricePointAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.pricePoint.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/[locale]/prices", "page");
  revalidatePath("/[locale]/admin/prices", "page");
}
