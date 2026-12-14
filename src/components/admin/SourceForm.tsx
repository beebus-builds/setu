"use client";

import { useActionState } from "react";
import { addSourceAction, type SourceFormState } from "@/actions/wire";

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-accent";
const labelClass = "text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted";

export default function SourceForm() {
  const [state, formAction, pending] = useActionState<SourceFormState, FormData>(
    addSourceAction,
    null,
  );

  return (
    <form action={formAction} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="source-name" className={labelClass}>
            Name
          </label>
          <input
            id="source-name"
            name="name"
            required
            placeholder="BBC World"
            className={`mt-1 ${inputClass}`}
          />
        </div>
        <div>
          <label htmlFor="source-url" className={labelClass}>
            RSS / Atom URL
          </label>
          <input
            id="source-url"
            name="url"
            required
            type="url"
            placeholder="https://example.com/rss.xml"
            className={`mt-1 ${inputClass}`}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="source-site" className={labelClass}>
            Site URL (optional)
          </label>
          <input id="source-site" name="siteUrl" type="url" className={`mt-1 ${inputClass}`} />
        </div>
        <div>
          <label htmlFor="source-category" className={labelClass}>
            Beat
          </label>
          <select id="source-category" name="category" className={`mt-1 ${inputClass}`} defaultValue="world">
            <option value="world">World</option>
            <option value="technology">Technology</option>
            <option value="science">Science</option>
            <option value="sport">Sport</option>
            <option value="accident">Accident / disaster</option>
            <option value="conflict">Conflict</option>
            <option value="economy">Economy</option>
            <option value="culture">Culture</option>
          </select>
        </div>
        <div>
          <label htmlFor="source-language" className={labelClass}>
            Feed language
          </label>
          <select id="source-language" name="language" className={`mt-1 ${inputClass}`} defaultValue="en">
            <option value="en">English</option>
            <option value="ne">Nepali</option>
            <option value="de">German</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 rounded-lg border border-line bg-paper-deep/40 p-3 text-[11.5px] text-ink-soft">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="autoDraft" defaultChecked className="accent-accent" />
          Draft stories automatically
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="autoPublish" className="accent-accent" />
          Auto-publish high-scoring items (not recommended without review)
        </label>
      </div>

      {state?.error && <p className="text-[11.5px] text-accent">{state.error}</p>}
      {state?.ok && <p className="text-[11.5px] text-jade">Source added.</p>}

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-ink px-4 py-1.5 text-[11.5px] font-semibold text-paper transition hover:bg-accent disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add source"}
      </button>
    </form>
  );
}
