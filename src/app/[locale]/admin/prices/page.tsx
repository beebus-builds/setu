import { notFound } from "next/navigation";
import Link from "next/link";
import { isLocale } from "@/lib/i18n";
import { db } from "@/lib/db";
import { deletePricePointAction, syncPricesAction } from "@/actions/prices";
import { formatPriceValue } from "@/lib/prices";
import PricePointForm from "@/components/admin/PricePointForm";
import ConfirmSubmitButton from "@/components/admin/ConfirmSubmitButton";

type PageProps = { params: Promise<{ locale: string }> };

export default async function AdminPricesPage({ params }: PageProps) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw;

  const points = await db.pricePoint.findMany({
    orderBy: [{ metric: "asc" }, { recordedAt: "desc" }],
    take: 160,
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink">Price Watch</h2>
          <p className="mt-0.5 text-[12px] text-muted">
            Every reading is public. Global FX, commodities, crypto and indices sync automatically
            from public feeds; add Nepal or Germany pump readings here.
          </p>
        </div>
        <Link href={`/${locale}/prices`} className="text-[11.5px] font-medium text-accent">
          Open public page →
        </Link>
      </div>

      <section className="rounded-xl border border-line bg-surface p-5">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
          Add a reading
        </h3>
        <div className="mt-4">
          <PricePointForm />
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink">
            Live global feed
          </h3>
          <p className="mt-1 text-[11.5px] text-muted">
            ECB/Frankfurter FX and Yahoo Finance markets. The public page also refreshes itself
            automatically, so this button is only for an immediate manual pull.
          </p>
        </div>
        <form action={syncPricesAction}>
          <button
            type="submit"
            className="rounded-full bg-ink px-4 py-2 text-[11.5px] font-semibold text-paper transition hover:bg-accent"
          >
            ↻ Sync live prices
          </button>
        </form>
      </section>

      <section className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full text-left text-[12px]">
          <thead className="border-b border-line text-[10px] uppercase tracking-[0.1em] text-muted">
            <tr>
              <th className="px-3 py-2">Metric</th>
              <th className="px-3 py-2">Region</th>
              <th className="px-3 py-2 text-right">Value</th>
              <th className="px-3 py-2">Recorded</th>
              <th className="px-3 py-2">Source</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {points.map((point) => (
              <tr key={point.id}>
                <td className="px-3 py-2">
                  <p className="font-medium text-ink">{point.label}</p>
                  <p className="text-[10px] text-muted">{point.metric}</p>
                </td>
                <td className="px-3 py-2 text-muted">{point.region}</td>
                <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-ink">
                  {formatPriceValue(point.value, point.currency, locale)}
                </td>
                <td className="whitespace-nowrap px-3 py-2 tabular-nums text-muted">
                  {point.recordedAt.toISOString().slice(0, 10)}
                </td>
                <td className="max-w-[12rem] truncate px-3 py-2 text-muted">
                  {point.source ?? "—"}
                </td>
                <td className="px-3 py-2 text-right">
                  <form action={deletePricePointAction} className="inline">
                    <input type="hidden" name="id" value={point.id} />
                    <ConfirmSubmitButton
                      message={`Delete the ${point.label} reading from ${point.recordedAt.toISOString().slice(0, 10)}?`}
                      className="rounded-full p-1.5 text-muted transition hover:bg-accent/10 hover:text-accent"
                    />
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {points.length === 0 && (
          <p className="px-4 py-10 text-center text-xs text-muted">
            No readings yet. Add fuel, remittance or exchange-rate figures above.
          </p>
        )}
      </section>
    </div>
  );
}
