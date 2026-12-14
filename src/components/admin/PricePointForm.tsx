"use client";

import { useActionState } from "react";
import { addPricePointAction, type PriceFormState } from "@/actions/prices";

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-accent";
const labelClass = "text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted";

export default function PricePointForm() {
  const [state, formAction, pending] = useActionState<PriceFormState, FormData>(
    addPricePointAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="price-metric" className={labelClass}>
            Metric key
          </label>
          <input
            id="price-metric"
            name="metric"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            placeholder="petrol-kathmandu"
            className={`mt-1 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="price-label" className={labelClass}>
            Label
          </label>
          <input
            id="price-label"
            name="label"
            required
            placeholder="Petrol, Kathmandu"
            className={`mt-1 ${inputClass}`}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="price-value" className={labelClass}>
            Value
          </label>
          <input
            id="price-value"
            name="value"
            required
            type="number"
            min="0.0001"
            step="any"
            className={`mt-1 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="price-currency" className={labelClass}>
            Currency
          </label>
          <input
            id="price-currency"
            name="currency"
            required
            maxLength={6}
            defaultValue="NPR"
            className={`mt-1 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="price-unit" className={labelClass}>
            Unit
          </label>
          <input
            id="price-unit"
            name="unit"
            required
            maxLength={20}
            defaultValue="litre"
            className={`mt-1 ${inputClass}`}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="price-region" className={labelClass}>
            Region
          </label>
          <select id="price-region" name="region" className={`mt-1 ${inputClass}`} defaultValue="NP">
            <option value="NP">Nepal</option>
            <option value="DE">Germany</option>
            <option value="INTL">World</option>
          </select>
        </div>
        <div>
          <label htmlFor="price-date" className={labelClass}>
            Reading date
          </label>
          <input id="price-date" type="date" name="recordedAt" required className={`mt-1 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="price-source" className={labelClass}>
            Source (optional)
          </label>
          <input id="price-source" name="source" maxLength={200} className={`mt-1 ${inputClass}`} />
        </div>
      </div>

      {state?.error && <p className="text-[11.5px] text-accent">{state.error}</p>}
      {state?.ok && <p className="text-[11.5px] text-jade">{state.message ?? "Saved."}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ink px-4 py-1.5 text-[11.5px] font-semibold text-paper transition hover:bg-accent disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save reading"}
      </button>
    </form>
  );
}
