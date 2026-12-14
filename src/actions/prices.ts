"use server";

import { revalidatePath } from "next/cache";
import { requireEditor } from "@/lib/auth";
import { db } from "@/lib/db";
import { syncGlobalPrices } from "@/lib/pricefeed";
import { firstError, pricePointSchema } from "@/lib/validation";

export type PriceFormState = { error?: string; ok?: boolean; message?: string } | null;

function str(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function addPricePointAction(
  _prev: PriceFormState,
  formData: FormData,
): Promise<PriceFormState> {
  try {
    await requireEditor();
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

  try {
    await db.pricePoint.create({
      data: {
        metric: input.metric,
        label: input.label,
        unit: input.unit,
        currency: input.currency,
        region: input.region,
        value: input.value,
        recordedAt: new Date(`${input.recordedAt}T00:00:00.000Z`),
        source: input.source || null,
      },
    });
  } catch {
    return { error: "There is already a reading for this metric on that date." };
  }

  revalidatePath("/[locale]/prices", "page");
  revalidatePath("/[locale]/admin/prices", "page");
  revalidatePath("/[locale]", "page");

  return { ok: true, message: "Reading saved." };
}

export async function deletePricePointAction(formData: FormData) {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await db.pricePoint.delete({ where: { id } }).catch(() => undefined);
  revalidatePath("/[locale]/prices", "page");
  revalidatePath("/[locale]/admin/prices", "page");
}

/** Pull the public price feeds immediately (the page also self-refreshes). */
export async function syncPricesAction() {
  await requireEditor();
  await syncGlobalPrices({ historyDays: 30 }).catch(() => undefined);
  revalidatePath("/[locale]/prices", "page");
  revalidatePath("/[locale]/admin/prices", "page");
}
