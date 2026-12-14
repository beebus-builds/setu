"use client";

import { useActionState } from "react";
import { saveTopicAction, type TopicState } from "@/actions/topics";

export type TopicFormValues = {
  id?: string;
  slug: string;
  nameEn: string;
  nameNe: string;
  nameDe: string;
  blurbEn: string;
  blurbNe: string;
  blurbDe: string;
};

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-accent";

export default function TopicForm({ topic }: { topic?: TopicFormValues }) {
  const [state, formAction, pending] = useActionState<TopicState, FormData>(saveTopicAction, null);

  return (
    <form action={formAction} className="space-y-3">
      {topic?.id && <input type="hidden" name="id" value={topic.id} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
            Slug
          </label>
          <input
            name="slug"
            required
            defaultValue={topic?.slug}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            placeholder="nepal"
            className={`mt-1 ${inputClass}`}
          />
        </div>
        <div>
          <label className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
            English name
          </label>
          <input name="nameEn" required defaultValue={topic?.nameEn} placeholder="Nepal" className={`mt-1 ${inputClass}`} />
        </div>
        <div>
          <label className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
            Nepali name
          </label>
          <input name="nameNe" required defaultValue={topic?.nameNe} placeholder="नेपाल" className={`mt-1 ${inputClass}`} />
        </div>
        <div>
          <label className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
            German name
          </label>
          <input name="nameDe" required defaultValue={topic?.nameDe} placeholder="Nepal" className={`mt-1 ${inputClass}`} />
        </div>
      </div>

      <div className="grid gap-2">
        <input name="blurbEn" defaultValue={topic?.blurbEn} placeholder="Short English description" maxLength={240} className={inputClass} />
        <input name="blurbNe" defaultValue={topic?.blurbNe} placeholder="Short Nepali description" maxLength={240} className={inputClass} />
        <input name="blurbDe" defaultValue={topic?.blurbDe} placeholder="Short German description" maxLength={240} className={inputClass} />
      </div>

      {state?.error && <p className="text-[11.5px] text-accent">{state.error}</p>}
      {state?.ok && <p className="text-[11.5px] text-jade">Saved.</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ink px-4 py-1.5 text-[11.5px] font-semibold text-paper transition hover:bg-accent disabled:opacity-60"
      >
        {pending ? "Saving…" : topic?.id ? "Update topic" : "Create topic"}
      </button>
    </form>
  );
}
