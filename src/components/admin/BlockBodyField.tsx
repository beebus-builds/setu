"use client";

import { useMemo, useState } from "react";
import {
  blockWordCount,
  newBlockId,
  parseBlocks,
  serializeBlocks,
  type Block,
  type BlockType,
} from "@/lib/blocks";
import { renderMarkdown } from "@/lib/markdown";
import { uploadCoverFile, uploadErrorText } from "@/lib/cover-upload";
import type { Locale } from "@/lib/i18n";

const typeLabels: Record<BlockType, string> = {
  paragraph: "Text",
  heading2: "Heading",
  heading3: "Subheading",
  quote: "Quote",
  callout: "Callout",
  list: "List",
  image: "Image",
  divider: "Divider",
};

const insertOptions: { type: BlockType; label: string }[] = [
  { type: "paragraph", label: "+ Text" },
  { type: "heading2", label: "+ Heading" },
  { type: "list", label: "+ List" },
  { type: "quote", label: "+ Quote" },
  { type: "callout", label: "+ Callout" },
  { type: "image", label: "+ Image" },
  { type: "divider", label: "+ Divider" },
];

const fieldClass =
  "w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm leading-relaxed text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15";
const smallButton =
  "flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-paper-deep hover:text-accent active:scale-95";

export default function BlockBodyField({
  name,
  initialMarkdown,
  locale,
}: {
  name: string;
  initialMarkdown: string;
  locale: Locale;
}) {
  const [blocks, setBlocks] = useState<Block[]>(() => parseBlocks(initialMarkdown));
  const [mode, setMode] = useState<"blocks" | "raw">("blocks");
  const [raw, setRaw] = useState(initialMarkdown);
  const [preview, setPreview] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);
  const [blockError, setBlockError] = useState<string | null>(null);

  const serialized = useMemo(() => serializeBlocks(blocks), [blocks]);
  const currentMarkdown = mode === "raw" ? raw : serialized;
  const words = useMemo(
    () => currentMarkdown.trim().split(/\s+/).filter(Boolean).length,
    [currentMarkdown],
  );
  const minutes = Math.max(1, Math.round(words / 200));

  const updateBlock = (id: string, patch: Partial<Block>) => {
    setBlocks((current) => current.map((block) => (block.id === id ? { ...block, ...patch } : block)));
  };

  const addBlock = (type: BlockType) => {
    setBlocks((current) => [
      ...current,
      { id: newBlockId(), type, text: type === "list" ? "" : "" },
    ]);
  };

  const removeBlock = (id: string) => {
    setBlocks((current) =>
      current.length <= 1
        ? [{ id: newBlockId(), type: "paragraph", text: "" }]
        : current.filter((block) => block.id !== id),
    );
  };

  const duplicateBlock = (id: string) => {
    setBlocks((current) => {
      const index = current.findIndex((block) => block.id === id);
      if (index === -1) return current;
      const copy = { ...current[index], id: newBlockId() };
      return [...current.slice(0, index + 1), copy, ...current.slice(index + 1)];
    });
  };

  const moveBlock = (id: string, direction: -1 | 1) => {
    setBlocks((current) => {
      const index = current.findIndex((block) => block.id === id);
      const target = index + direction;
      if (index === -1 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const reorderTo = (draggedId: string, targetId: string) => {
    setBlocks((current) => {
      const from = current.findIndex((block) => block.id === draggedId);
      const to = current.findIndex((block) => block.id === targetId);
      if (from === -1 || to === -1 || from === to) return current;
      const next = [...current];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const switchMode = (next: "blocks" | "raw") => {
    if (next === "raw") setRaw(serialized);
    if (next === "blocks") setBlocks(parseBlocks(raw));
    setMode(next);
  };

  const uploadImage = async (blockId: string, file: File) => {
    setUploadingFor(blockId);
    setBlockError(null);
    const result = await uploadCoverFile(file);
    setUploadingFor(null);
    if ("url" in result) {
      updateBlock(blockId, { url: result.url });
    } else {
      setBlockError(uploadErrorText(locale, result.status, result.error));
    }
  };

  const toggleClass = (active: boolean) =>
    `rounded-full px-3 py-1.5 text-[11.5px] font-medium transition ${
      active ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-deep"
    }`;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Body</span>
        <div className="ml-auto flex gap-1 rounded-full border border-line bg-surface p-1">
          <button type="button" onClick={() => switchMode("blocks")} aria-pressed={mode === "blocks"} className={toggleClass(mode === "blocks")}>
            Blocks
          </button>
          <button type="button" onClick={() => switchMode("raw")} aria-pressed={mode === "raw"} className={toggleClass(mode === "raw")}>
            Markdown
          </button>
          <button type="button" onClick={() => setPreview((value) => !value)} aria-pressed={preview} className={toggleClass(preview)}>
            Preview
          </button>
        </div>
      </div>

      <input type="hidden" name={name} value={currentMarkdown} readOnly />

      {mode === "raw" ? (
        <textarea
          aria-label="Article body (Markdown)"
          value={raw}
          onChange={(event) => setRaw(event.target.value)}
          rows={16}
          className={`${fieldClass} mt-2 font-mono text-[12.5px] leading-relaxed`}
          placeholder={"## Heading\n\nParagraph with **bold** and [a link](https://…)."}
        />
      ) : (
        <>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {insertOptions.map((option) => (
              <button
                key={option.type}
                type="button"
                onClick={() => addBlock(option.type)}
                className="inline-flex min-h-9 items-center rounded-full border border-dashed border-line bg-surface px-3 text-[11.5px] font-medium text-ink-soft transition hover:border-accent hover:text-accent active:scale-[.98]"
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-3">
            {blocks.map((block, index) => (
              <article
                key={block.id}
                className={`overflow-hidden rounded-xl border bg-surface transition-shadow ${
                  dragId === block.id ? "border-accent shadow-lg shadow-accent/10" : "border-line"
                }`}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (dragId && dragId !== block.id) reorderTo(dragId, block.id);
                }}
                onDragEnd={() => setDragId(null)}
              >
                <header
                  draggable
                  onDragStart={() => setDragId(block.id)}
                  className="flex cursor-grab items-center gap-1 border-b border-line/70 bg-paper px-2 py-1 active:cursor-grabbing"
                  title="Drag to reorder"
                >
                  <span aria-hidden="true" className="px-1 text-muted">
                    ⠿
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                    {typeLabels[block.type]}
                  </span>
                  <span className="ml-auto flex items-center">
                    <button type="button" aria-label="Move up" title="Move up" disabled={index === 0} onClick={() => moveBlock(block.id, -1)} className={`${smallButton} disabled:opacity-30`}>
                      ↑
                    </button>
                    <button type="button" aria-label="Move down" title="Move down" disabled={index === blocks.length - 1} onClick={() => moveBlock(block.id, 1)} className={`${smallButton} disabled:opacity-30`}>
                      ↓
                    </button>
                    <button type="button" aria-label="Duplicate block" title="Duplicate" onClick={() => duplicateBlock(block.id)} className={smallButton}>
                      ⧉
                    </button>
                    <button type="button" aria-label="Delete block" title="Delete" onClick={() => removeBlock(block.id)} className={`${smallButton} hover:text-accent`}>
                      ×
                    </button>
                  </span>
                </header>

                <div className={`p-3 ${block.type === "callout" ? "border-l-4 border-l-accent bg-accent/[0.04]" : ""}`}>
                  {block.type === "paragraph" && (
                    <textarea
                      aria-label="Paragraph text"
                      value={block.text}
                      onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                      rows={Math.min(12, Math.max(3, block.text.split("\n").length + 1))}
                      placeholder="Write a paragraph…"
                      className={`${fieldClass} resize-y`}
                    />
                  )}
                  {block.type === "heading2" && (
                    <input
                      aria-label="Heading text"
                      value={block.text}
                      onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                      placeholder="Heading"
                      className="w-full border-0 bg-transparent font-serif text-2xl font-semibold text-ink outline-none placeholder:text-muted/60"
                    />
                  )}
                  {block.type === "heading3" && (
                    <input
                      aria-label="Subheading text"
                      value={block.text}
                      onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                      placeholder="Subheading"
                      className="w-full border-0 bg-transparent font-serif text-lg font-semibold text-ink outline-none placeholder:text-muted/60"
                    />
                  )}
                  {block.type === "quote" && (
                    <textarea
                      aria-label="Quote text"
                      value={block.text}
                      onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                      rows={3}
                      placeholder="A quotation worth highlighting…"
                      className="w-full resize-y border-0 bg-transparent font-serif text-[17px] italic leading-relaxed text-ink outline-none placeholder:text-muted/60"
                    />
                  )}
                  {block.type === "callout" && (
                    <textarea
                      aria-label="Callout text"
                      value={block.text}
                      onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                      rows={3}
                      placeholder="Note the reader should not miss…"
                      className={`${fieldClass} resize-y bg-surface`}
                    />
                  )}
                  {block.type === "list" && (
                    <>
                      <textarea
                        aria-label="List items, one per line"
                        value={block.text}
                        onChange={(event) => updateBlock(block.id, { text: event.target.value })}
                        rows={Math.min(10, Math.max(3, block.text.split("\n").length + 1))}
                        placeholder={"One item per line\nAnother item"}
                        className={`${fieldClass} resize-y font-mono text-[13px]`}
                      />
                      <p className="mt-1 text-[10px] text-muted">One item per line.</p>
                    </>
                  )}
                  {block.type === "image" && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        <input
                          aria-label="Image URL"
                          value={block.url ?? ""}
                          onChange={(event) => updateBlock(block.id, { url: event.target.value })}
                          placeholder="Image URL (https://…)"
                          className={`${fieldClass} min-w-0 flex-1`}
                        />
                        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line bg-paper px-4 text-[11.5px] font-medium text-ink-soft transition hover:border-accent hover:text-accent active:scale-[.98]">
                          {uploadingFor === block.id ? "Uploading…" : "Upload"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                            className="sr-only"
                            disabled={uploadingFor === block.id}
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void uploadImage(block.id, file);
                              event.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                      <input
                        aria-label="Image alt text"
                        value={block.alt ?? ""}
                        onChange={(event) => updateBlock(block.id, { alt: event.target.value })}
                        placeholder="Alt text (what the image shows)"
                        className={fieldClass}
                      />
                      <input
                        aria-label="Image caption"
                        value={block.caption ?? ""}
                        onChange={(event) => updateBlock(block.id, { caption: event.target.value })}
                        placeholder="Caption (optional)"
                        className={fieldClass}
                      />
                      {block.url && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={block.url} alt={block.alt ?? ""} className="max-h-64 w-full rounded-lg object-cover" />
                      )}
                    </div>
                  )}
                  {block.type === "divider" && (
                    <p aria-hidden="true" className="py-2 text-center tracking-[0.5em] text-muted">
                      ···
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          <button
            type="button"
            onClick={() => addBlock("paragraph")}
            className="mt-3 w-full rounded-lg border border-dashed border-line py-2.5 text-[12px] font-medium text-muted transition hover:border-accent hover:text-accent active:scale-[.99]"
          >
            + Add block
          </button>
        </>
      )}

      {blockError && (
        <p role="alert" className="mt-2 text-[11px] font-medium text-accent">
          {blockError}
        </p>
      )}

      <p className="mt-2 text-[10.5px] text-muted">
        {words} words · about {minutes} min read
        {mode === "blocks" ? ` · ${blockWordCount(blocks)} in blocks` : ""}
      </p>

      {preview && (
        <div className="mt-3 rounded-xl border border-line bg-paper p-4 sm:p-5">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Preview</p>
          {currentMarkdown.trim() ? (
            <div className="article-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(currentMarkdown) }} />
          ) : (
            <p className="text-sm text-muted">Nothing to preview yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
