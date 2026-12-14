"use client";

import { useActionState } from "react";
import { createCalendarEventAction, type CalendarFormState } from "@/actions/calendar";

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-accent";
const labelClass = "text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted";

export default function CalendarEventForm() {
  const [state, formAction, pending] = useActionState<CalendarFormState, FormData>(
    createCalendarEventAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="calendar-date" className={labelClass}>
            Date
          </label>
          <input id="calendar-date" type="date" name="date" required className={`mt-1 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="calendar-end" className={labelClass}>
            End date (optional)
          </label>
          <input id="calendar-end" type="date" name="endDate" className={`mt-1 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="calendar-region" className={labelClass}>
            Region
          </label>
          <select id="calendar-region" name="region" className={`mt-1 ${inputClass}`} defaultValue="NP">
            <option value="NP">Nepal</option>
            <option value="DE">Germany</option>
            <option value="INTL">World</option>
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="calendar-kind" className={labelClass}>
            Type
          </label>
          <select id="calendar-kind" name="kind" className={`mt-1 ${inputClass}`} defaultValue="COMMUNITY">
            <option value="COMMUNITY">Community</option>
            <option value="HOLIDAY">Public holiday</option>
            <option value="FESTIVAL">Festival</option>
            <option value="OBSERVANCE">Observance</option>
          </select>
        </div>
        <div>
          <label htmlFor="calendar-source" className={labelClass}>
            Source (optional)
          </label>
          <input id="calendar-source" name="source" maxLength={200} className={`mt-1 ${inputClass}`} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="calendar-title-en" className={labelClass}>
            English title
          </label>
          <input id="calendar-title-en" name="titleEn" required maxLength={120} className={`mt-1 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="calendar-title-ne" className={labelClass}>
            Nepali title
          </label>
          <input id="calendar-title-ne" name="titleNe" required maxLength={120} lang="ne" className={`mt-1 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="calendar-title-de" className={labelClass}>
            German title
          </label>
          <input id="calendar-title-de" name="titleDe" required maxLength={120} lang="de" className={`mt-1 ${inputClass}`} />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <input name="noteEn" maxLength={240} placeholder="English note" className={inputClass} />
        <input name="noteNe" maxLength={240} placeholder="नेपाली टिप्पणी" lang="ne" className={inputClass} />
        <input name="noteDe" maxLength={240} placeholder="Deutscher Hinweis" lang="de" className={inputClass} />
      </div>

      {state?.error && <p className="text-[11.5px] text-accent">{state.error}</p>}
      {state?.ok && <p className="text-[11.5px] text-jade">{state.message ?? "Saved."}</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ink px-4 py-1.5 text-[11.5px] font-semibold text-paper transition hover:bg-accent disabled:opacity-60"
      >
        {pending ? "Saving…" : "Add date"}
      </button>
    </form>
  );
}
