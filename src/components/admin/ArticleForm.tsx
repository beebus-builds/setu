"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { saveArticleAction, type ArticleFormState } from "@/actions/articles";
import BlockBodyField from "@/components/admin/BlockBodyField";
import { uploadCoverFile, uploadErrorText } from "@/lib/cover-upload";
import { locales, localeNames, type Locale } from "@/lib/i18n";

export type ArticleFormInitial = {
  id?: string;
  slug: string;
  topicId: string;
  status: string;
  featured: boolean;
  coverImage: string;
  coverCredit: string;
  publishedAt: string;
  tags: string[];
  translations: Record<
    Locale,
    { title: string; summary: string; body: string; seoTitle: string; seoDescription: string } | null
  >;
};

const emptyTranslation = { title: "", summary: "", body: "", seoTitle: "", seoDescription: "" };

// Keep in sync with MAX_SLUG_LENGTH in src/lib/validation.ts. Duplicated
// here so the client bundle doesn't pull in the server validation module.
const SLUG_MAX_LENGTH = 40;

function truncateSlug(slug: string, maxLength: number = SLUG_MAX_LENGTH) {
  const clean = slug.replace(/^-+|-+$/g, "");
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength);
  // Word ends exactly at the limit (next char is the separator): keep it all.
  if (clean[maxLength] === "-") return cut.replace(/-+$/g, "");
  const lastHyphen = cut.lastIndexOf("-");
  const truncated = lastHyphen >= Math.floor(maxLength / 2) ? cut.slice(0, lastHyphen) : cut;
  return truncated.replace(/-+$/g, "");
}

function localSlug(value: string) {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return truncateSlug(slug);
}

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-accent";

function TagInput({ value, onChange }: { value: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const tag = raw.trim().replace(/,+$/, "");
    if (!tag || value.length >= 8) return;
    if (!value.includes(tag)) onChange([...value, tag]);
    setDraft("");
  };
  return (
    <div>
      <input type="hidden" name="tags" value={value.join(", ")} readOnly />
      <div className="mt-1 flex flex-wrap items-center gap-1.5 rounded-lg border border-line bg-surface px-2 py-1.5 transition focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-paper-deep py-1 pl-3 pr-1.5 text-[11.5px] font-medium text-ink-soft"
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove tag ${tag}`}
              onClick={() => onChange(value.filter((entry) => entry !== tag))}
              className="flex h-5 w-5 items-center justify-center rounded-full text-muted transition hover:text-accent active:scale-90"
            >
              ×
            </button>
          </span>
        ))}
        <input
          aria-label="Add tag"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === ",") {
              event.preventDefault();
              add(draft);
            }
          }}
          onBlur={() => add(draft)}
          placeholder={value.length >= 8 ? "" : "Add tag…"}
          maxLength={60}
          className="min-w-[7rem] flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/60"
        />
      </div>
      <p className="mt-1 text-[10px] text-muted">Press Enter to add. Up to 8 tags.</p>
    </div>
  );
}

export default function ArticleForm({
  locale,
  topics,
  initial,
  saved,
}: {
  locale: Locale;
  topics: { id: string; name: string }[];
  initial?: ArticleFormInitial;
  saved?: boolean;
}) {
  const [state, formAction, pending] = useActionState<ArticleFormState, FormData>(
    saveArticleAction,
    null,
  );

  const [tab, setTab] = useState<Locale>("en");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const slugTouched = useRef(Boolean(initial?.slug));
  const [coverImage, setCoverImage] = useState(initial?.coverImage ?? "");
  const [pubValue, setPubValue] = useState(initial?.publishedAt ?? "");
  const [uploading, setUploading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [tags, setTags] = useState<string[]>(initial?.tags ?? []);
  const [pendingRecovery, setPendingRecovery] = useState<{
    when: number;
    fields: Record<string, string>;
  } | null>(null);
  const [restoredBodies, setRestoredBodies] = useState<Partial<Record<Locale, string>> | null>(null);
  const [restoreNonce, setRestoreNonce] = useState(0);
  const storageKey = `setu-autosave:${initial?.id ?? "new"}`;

  // The server sends the stored instant as a UTC wall-clock string; show it
  // in the editor's own timezone so the picker reads correctly.
  useEffect(() => {
    const el = document.getElementById("publishedAt") as HTMLInputElement | null;
    if (!el?.value) return;
    const raw = el.value;
    const hasZone = /Z$|[+-]\d{2}:?\d{2}$/.test(raw);
    const date = new Date(hasZone ? raw : `${raw}Z`);
    if (Number.isNaN(date.getTime())) return;
    const pad = (value: number) => String(value).padStart(2, "0");
    const local = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
    el.value = local;
    setPubValue(local);
  }, []);
  // Autosave a local draft every few seconds so a closed tab never loses work.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { when?: number; fields?: Record<string, string> };
        if (parsed.fields) setPendingRecovery({ when: parsed.when ?? Date.now(), fields: parsed.fields });
      }
    } catch {
      // storage unavailable — autosave is best-effort
    }
  }, [storageKey]);

  useEffect(() => {
    if (!saved) return;
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    setPendingRecovery(null);
  }, [saved, storageKey]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const form = formRef.current;
      if (!form) return;
      try {
        const data = new FormData(form);
        const fields: Record<string, string> = {};
        data.forEach((value, key) => {
          if (typeof value === "string") fields[key] = value;
        });
        window.localStorage.setItem(storageKey, JSON.stringify({ when: Date.now(), fields }));
      } catch {
        // ignore quota/unavailable storage
      }
    }, 8000);
    return () => window.clearInterval(timer);
  }, [storageKey]);

  const restoreRecovery = () => {
    if (!pendingRecovery || !formRef.current) return;
    const fields = pendingRecovery.fields;
    const bodies: Partial<Record<Locale, string>> = {};
    for (const [name, value] of Object.entries(fields)) {
      if (name === "coverImage") {
        setCoverImage(value);
        continue;
      }
      if (name === "slug") {
        slugTouched.current = true;
        setSlug(value);
        continue;
      }
      if (name === "tags") {
        setTags(value.split(",").map((entry) => entry.trim()).filter(Boolean).slice(0, 8));
        continue;
      }
      if (name === "en.body" || name === "ne.body" || name === "de.body") {
        bodies[name.slice(0, 2) as Locale] = value;
        continue;
      }
      if (name === "locale" || name === "id") continue;
      formRef.current.querySelectorAll(`[name="${name}"]`).forEach((el) => {
        if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = value === "on";
        else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) {
          el.value = value;
        }
      });
      if (name === "publishedAt") setPubValue(value);
    }
    if (Object.keys(bodies).length > 0) {
      setRestoredBodies(bodies);
      setRestoreNonce((nonce) => nonce + 1);
    }
    setPendingRecovery(null);
  };

  const discardRecovery = () => {
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    setPendingRecovery(null);
  };

  const [uploadError, setUploadError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const result = await uploadCoverFile(file);
      if ("url" in result) setCoverImage(result.url);
      else setUploadError(uploadErrorText(locale, result.status, result.error));
    } catch {
      setUploadError(uploadErrorText(locale, 0, undefined));
    } finally {
      setUploading(false);
    }
  };

  const errorMessage = state?.error?.startsWith("SLUG_TAKEN:")
    ? `The slug “${state.error.split(":")[1]}” is already used by another article.`
    : state?.error;

  return (
    <form
      ref={formRef}
      action={formAction}
      className="space-y-6"
      onSubmit={(event) => {
        // Convert the picker's local time to an exact UTC instant so the
        // server stores the moment the editor actually picked.
        const el = event.currentTarget.querySelector<HTMLInputElement>('input[name="publishedAt"]');
        if (el?.value) {
          const parsed = new Date(el.value);
          if (!Number.isNaN(parsed.getTime())) el.value = parsed.toISOString();
        }
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="coverImage" value={coverImage} />
      <input type="hidden" name="slug" value={slug} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={`/${locale}/admin/articles`} className="text-[11.5px] text-muted hover:text-accent">
            ← All articles
          </Link>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
            {initial?.id ? "Edit article" : "New article"}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {initial?.slug && initial.status === "PUBLISHED" && (
            <Link
              href={`/${locale}/news/${initial.slug}`}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] font-medium text-ink-soft hover:border-accent hover:text-accent"
            >
              View live ↗
            </Link>
          )}
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-accent px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-accent-dark disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save article"}
          </button>
        </div>
      </div>

      {saved && (
        <p className="rounded-lg border border-jade/25 bg-jade/5 px-3 py-2 text-xs text-jade">
          Article saved.
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-xs text-accent">
          {errorMessage}
        </p>
      )}

      {pendingRecovery && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-lg border border-gilt/40 bg-gilt/10 px-3 py-2 text-xs text-ink"
        >
          <span>
            Recovered unsaved changes from {new Date(pendingRecovery.when).toLocaleString()}.
          </span>
          <button
            type="button"
            onClick={restoreRecovery}
            className="inline-flex min-h-8 items-center rounded-full bg-ink px-3.5 text-[11px] font-semibold text-paper transition hover:bg-accent active:scale-[.98]"
          >
            Restore draft
          </button>
          <button
            type="button"
            onClick={discardRecovery}
            className="inline-flex min-h-8 items-center rounded-full border border-line bg-surface px-3.5 text-[11px] font-semibold text-ink-soft transition hover:border-accent hover:text-accent active:scale-[.98]"
          >
            Discard
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_19rem]">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5 rounded-full border border-line bg-surface p-1">
            {locales.map((option) => {
              const hasContent = Boolean(initial?.translations[option]?.title);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setTab(option)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition ${
                    tab === option ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-deep"
                  }`}
                >
                  {localeNames[option]}
                  {hasContent && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        tab === option ? "bg-paper/70" : "bg-jade"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
            <span className="ml-auto self-center pr-2 text-[10.5px] text-muted">
              English is the master edition
            </span>
          </div>

          {locales.map((option) => {
            const translation = initial?.translations[option] ?? emptyTranslation;
            return (
              <section
                key={option}
                className={`space-y-4 rounded-xl border border-line bg-paper p-4 sm:p-5 ${
                  tab === option ? "block" : "hidden"
                }`}
              >
                <div>
                  <label
                    htmlFor={`${option}.title`}
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted"
                  >
                    Headline · {localeNames[option]}
                    {option === "en" && <span className="ml-1 text-accent">*</span>}
                  </label>
                  <input
                    id={`${option}.title`}
                    name={`${option}.title`}
                    defaultValue={translation.title}
                    required={option === "en"}
                    maxLength={200}
                    onChange={
                      option === "en"
                        ? (event) => {
                            if (!slugTouched.current) setSlug(localSlug(event.target.value));
                          }
                        : undefined
                    }
                    placeholder={
                      option === "ne" ? "शीर्षक लेख्नुहोस्…" : option === "de" ? "Schlagzeile…" : "Headline…"
                    }
                    className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3 py-2 font-serif text-lg font-semibold text-ink outline-none focus:border-accent"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`${option}.summary`}
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted"
                  >
                    Standfirst / summary
                  </label>
                  <textarea
                    id={`${option}.summary`}
                    name={`${option}.summary`}
                    defaultValue={translation.summary}
                    required={option === "en"}
                    rows={2}
                    maxLength={500}
                    className={`mt-1.5 ${inputClass}`}
                  />
                </div>

                <BlockBodyField
                  key={`${option}-${restoreNonce}`}
                  name={`${option}.body`}
                  initialMarkdown={restoredBodies?.[option] ?? translation.body}
                  locale={locale}
                />

                <details className="rounded-lg border border-line bg-surface px-3 py-2">
                  <summary className="cursor-pointer text-[11.5px] font-medium text-ink-soft">
                    SEO overrides (optional)
                  </summary>
                  <div className="mt-3 grid gap-3">
                    <input
                      name={`${option}.seoTitle`}
                      defaultValue={translation.seoTitle}
                      placeholder="SEO title"
                      maxLength={200}
                      className={inputClass}
                    />
                    <textarea
                      name={`${option}.seoDescription`}
                      defaultValue={translation.seoDescription}
                      placeholder="Meta description"
                      maxLength={320}
                      rows={2}
                      className={inputClass}
                    />
                  </div>
                </details>
              </section>
            );
          })}
        </div>

        <aside className="space-y-4">
          <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <div>
              <label htmlFor="slugInput" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                URL slug
              </label>
              <input
                id="slugInput"
                value={slug}
                onChange={(event) => {
                  slugTouched.current = true;
                  setSlug(event.target.value);
                }}
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                className={`mt-1 ${inputClass}`}
                placeholder="my-story"
              />
              <p className="mt-1 truncate text-[10px] text-muted">
                /{locale}/news/{slug || "…"}
              </p>
            </div>

            <div>
              <label htmlFor="status" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                Status
              </label>
              <select id="status" name="status" defaultValue={initial?.status ?? "DRAFT"} className={`mt-1 ${inputClass}`}>
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>

            <div>
              <label htmlFor="publishedAt" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                Publish date
              </label>
              <input
                id="publishedAt"
                name="publishedAt"
                type="datetime-local"
                defaultValue={initial?.publishedAt ?? ""}
                onChange={(event) => setPubValue(event.target.value)}
                className={`mt-1 ${inputClass}`}
              />
              <p className="mt-1 text-[10px] text-muted">Leave empty to publish now.</p>
              {pubValue && new Date(pubValue).getTime() > Date.now() && (
                <p role="status" className="mt-1 text-[11px] font-medium text-accent">
                  This date is in the future — the article stays hidden until then.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="topicId" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                Topic
              </label>
              <select id="topicId" name="topicId" defaultValue={initial?.topicId ?? ""} className={`mt-1 ${inputClass}`}>
                <option value="">No topic</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                Tags
              </span>
              <TagInput value={tags} onChange={setTags} />
            </div>

            <label className="flex items-center gap-2 text-[12px] text-ink-soft">
              <input
                type="checkbox"
                name="featured"
                defaultChecked={initial?.featured ?? false}
                className="h-4 w-4 accent-[#b3202a]"
              />
              Feature on the homepage
            </label>
          </section>

          <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">Cover image</p>
            {coverImage ? (
              <div className="space-y-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverImage} alt="Cover preview" className="aspect-[16/10] w-full rounded-lg object-cover" />
                <button
                  type="button"
                  onClick={() => setCoverImage("")}
                  className="text-[11px] text-accent hover:underline"
                >
                  Remove image
                </button>
              </div>
            ) : (
              <div className="flex aspect-[16/10] items-center justify-center rounded-lg border border-dashed border-line bg-paper text-center text-[11px] text-muted">
                No cover image
              </div>
            )}

            <label className="block cursor-pointer rounded-full border border-line px-3 py-1.5 text-center text-[11.5px] font-medium text-ink-soft transition hover:border-accent hover:text-accent">
              {uploading ? "Uploading…" : "Upload image"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                className="sr-only"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void upload(file);
                  event.target.value = "";
                }}
              />
            </label>
            {uploadError && <p className="text-[10.5px] text-accent">{uploadError}</p>}

            <input
              name="coverCredit"
              defaultValue={initial?.coverCredit ?? ""}
              placeholder="Photo credit (optional)"
              maxLength={200}
              className={inputClass}
            />
          </section>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-full border border-ink bg-ink px-4 py-2 text-[12.5px] font-semibold text-paper transition hover:bg-accent hover:border-accent disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save article"}
          </button>
        </aside>
      </div>
    </form>
  );
}
