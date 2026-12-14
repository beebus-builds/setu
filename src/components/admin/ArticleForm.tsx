"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { saveArticleAction, type ArticleFormState } from "@/actions/articles";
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

function localSlug(value: string) {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug;
}

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-accent";

/** Downscale oversized covers in the browser so uploads stay small and fast. */
async function prepareCover(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1920;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    if (scale >= 1 && file.size <= 2_500_000) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      bitmap.close();
      return file;
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    return blob ? new File([blob], "cover.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

function uploadErrorText(locale: Locale, status: number, code?: string): string {
  if (status === 401 || status === 403 || code === "UNAUTHORIZED" || code === "FORBIDDEN") {
    return locale === "ne"
      ? "तस्बिर अपलोड गर्न सम्पादक वा प्रशासक खाता चाहिन्छ। सही खाताले साइन इन गरेर फेरि प्रयास गर्नुहोस्।"
      : locale === "de"
        ? "Zum Hochladen ist ein Redakteurs- oder Admin-Konto nötig. Melden Sie sich mit dem richtigen Konto an und versuchen Sie es erneut."
        : "You need an editor or admin account to upload images. Sign in with the right account and try again.";
  }
  if (status === 413) {
    return locale === "ne"
      ? "तस्बिर धेरै ठूलो छ। ६ MB भन्दा सानो तस्बिर प्रयोग गर्नुहोस्।"
      : locale === "de"
        ? "Das Bild ist zu groß. Verwenden Sie ein Bild unter 6 MB."
        : "That image is too large. Use an image under 6 MB.";
  }
  if (status === 415) {
    return locale === "ne"
      ? "JPG, PNG, WebP, AVIF वा GIF तस्बिर प्रयोग गर्नुहोस्।"
      : locale === "de"
        ? "Verwenden Sie ein JPG-, PNG-, WebP-, AVIF- oder GIF-Bild."
        : "Use a JPG, PNG, WebP, AVIF or GIF image.";
  }
  return locale === "ne"
    ? "अपलोड असफल भयो। कृपया फेरि प्रयास गर्नुहोस्।"
    : locale === "de"
      ? "Upload fehlgeschlagen. Bitte versuchen Sie es erneut."
      : "Upload failed. Please try again.";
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
  const [uploadError, setUploadError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const prepared = await prepareCover(file);
      const body = new FormData();
      body.set("file", prepared);
      const response = await fetch("/api/upload", {
        method: "POST",
        body,
        credentials: "same-origin",
        cache: "no-store",
      });
      const json = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!response.ok || !json.url) {
        setUploadError(uploadErrorText(locale, response.status, json.error));
      } else {
        setCoverImage(json.url);
      }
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

                <div>
                  <label
                    htmlFor={`${option}.body`}
                    className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted"
                  >
                    Body
                  </label>
                  <textarea
                    id={`${option}.body`}
                    name={`${option}.body`}
                    defaultValue={translation.body}
                    required={option === "en"}
                    rows={16}
                    className={`mt-1.5 ${inputClass} font-mono text-[12.5px] leading-relaxed`}
                  />
                  <p className="mt-1 text-[10.5px] text-muted">
                    Markdown: ## heading · **bold** · *italic* · - list · &gt; quote · [link](https://…)
                  </p>
                </div>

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
              <label htmlFor="tags" className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted">
                Tags
              </label>
              <input
                id="tags"
                name="tags"
                defaultValue={initial?.tags.join(", ") ?? ""}
                placeholder="energy, migration, football"
                className={`mt-1 ${inputClass}`}
              />
              <p className="mt-1 text-[10px] text-muted">Comma separated, up to 8.</p>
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
