"use client";

import { useActionState } from "react";
import { submitCalendarEventAction, type CalendarFormState } from "@/actions/calendar";

type Labels = {
  title: string;
  lead: string;
  date: string;
  region: string;
  kind: string;
  eventTitle: string;
  note: string;
  submit: string;
  pending: string;
};

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-[12.5px] text-ink outline-none transition focus:border-accent";

export default function CommunityEventForm({ labels }: { labels: Labels }) {
  const [state, formAction, pending] = useActionState<CalendarFormState, FormData>(
    submitCalendarEventAction,
    null,
  );

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
        {labels.title}
      </p>
      <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{labels.lead}</p>

      {state?.ok ? (
        <p className="mt-3 rounded-lg border border-jade/25 bg-jade/5 px-3 py-2 text-[11.5px] text-jade">
          {state.message ?? labels.pending}
        </p>
      ) : (
        <form action={formAction} className="mt-3 space-y-2.5">
          <label className="block">
            <span className="mb-1 block text-[10.5px] uppercase tracking-[0.12em] text-muted">
              {labels.eventTitle}
            </span>
            <input name="title" required minLength={4} maxLength={120} className={inputClass} />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[10.5px] uppercase tracking-[0.12em] text-muted">
                {labels.date}
              </span>
              <input type="date" name="date" required className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] uppercase tracking-[0.12em] text-muted">
                {labels.region}
              </span>
              <select name="region" className={inputClass} defaultValue="NP">
                <option value="NP">Nepal</option>
                <option value="DE">Germany</option>
                <option value="INTL">World</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[10.5px] uppercase tracking-[0.12em] text-muted">
                {labels.kind}
              </span>
              <select name="kind" className={inputClass} defaultValue="COMMUNITY">
                <option value="COMMUNITY">Community</option>
                <option value="FESTIVAL">Festival</option>
                <option value="OBSERVANCE">Observance</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[10.5px] uppercase tracking-[0.12em] text-muted">
                {labels.note}
              </span>
              <input name="note" maxLength={240} className={inputClass} />
            </label>
          </div>

          {state?.error && (
            <p role="alert" className="text-[11.5px] text-accent">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-full bg-ink px-3 py-2 text-[12px] font-semibold text-paper transition hover:bg-ink-soft disabled:opacity-60"
          >
            {pending ? "…" : labels.submit}
          </button>
        </form>
      )}
    </div>
  );
}
