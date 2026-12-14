/**
 * Server-side machine translation for articles that only exist in one
 * edition. No API key is required to start:
 *
 *  1. LibreTranslate — used only if LIBRETRANSLATE_API_URL is configured
 *     (self-hosted or a paid plan; optional LIBRETRANSLATE_API_KEY).
 *  2. MyMemory — free official API (500 chars/request). Set MYMEMORY_EMAIL
 *     to raise the daily quota from ~1k to ~50k chars/day.
 *  3. Google Translate's public web endpoint — fallback when MyMemory is
 *     quota-limited or unreachable.
 *
 * Markdown structure (headings, lists, quotes, links, images) is preserved
 * by protecting non-text tokens before translation and restoring them after.
 */
import type { Locale } from "@/lib/i18n";

const CHUNK_MAX = 450; // MyMemory accepts at most ~500 chars per request.
const TIMEOUT_MS = 12_000;

function sentenceChunks(text: string, maxChars = CHUNK_MAX): string[] {
  const chunks: string[] = [];
  let current = "";
  const flush = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };
  const pushLong = (sentence: string) => {
    let rest = sentence;
    while (rest.length > maxChars) {
      const cut = rest.lastIndexOf(" ", maxChars);
      const piece = cut > 40 ? rest.slice(0, cut) : rest.slice(0, maxChars);
      chunks.push(piece.trim());
      rest = rest.slice(piece.length).trimStart();
    }
    if (rest) current = rest;
  };

  for (const sentence of text.replace(/\s+/g, " ").match(/[^.!?।…]+(?:[.!?।…]+)?/g) ?? []) {
    const s = sentence.trim();
    if (!s) continue;
    if (s.length > maxChars) {
      flush();
      pushLong(s);
      continue;
    }
    if (current && `${current} ${s}`.length > maxChars) flush();
    current = current ? `${current} ${s}` : s;
  }
  flush();
  return chunks;
}

async function fetchWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function viaLibreTranslate(
  text: string,
  from: Locale,
  to: Locale,
): Promise<string> {
  const base = process.env.LIBRETRANSLATE_API_URL;
  if (!base) throw new Error("LibreTranslate not configured");
  const res = await fetchWithTimeout(`${base.replace(/\/$/, "")}/translate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      q: text,
      source: from,
      target: to,
      format: "text",
      ...(process.env.LIBRETRANSLATE_API_KEY
        ? { api_key: process.env.LIBRETRANSLATE_API_KEY }
        : {}),
    }),
  });
  if (!res.ok) throw new Error(`LibreTranslate HTTP ${res.status}`);
  const data = (await res.json()) as { translatedText?: string };
  if (!data.translatedText) throw new Error("LibreTranslate empty response");
  return data.translatedText;
}

async function viaMyMemory(text: string, from: Locale, to: Locale): Promise<string> {
  const params = new URLSearchParams({ q: text, langpair: `${from}|${to}` });
  const email = process.env.MYMEMORY_EMAIL;
  if (email) params.set("de", email);
  const res = await fetchWithTimeout(
    `https://api.mymemory.translated.net/get?${params.toString()}`,
  );
  if (!res.ok) throw new Error(`MyMemory HTTP ${res.status}`);
  const data = (await res.json()) as {
    responseStatus?: number | string;
    responseData?: { translatedText?: string };
  };
  const status = Number(data.responseStatus ?? 0);
  const translated = data.responseData?.translatedText ?? "";
  // Quota exhaustion comes back as a warning sentence with HTTP 200.
  if (
    status !== 200 ||
    /MYMEMORY WARNING|QUOTA|INVALID/i.test(translated) ||
    !translated.trim()
  ) {
    throw new Error(`MyMemory status ${status}: ${translated.slice(0, 80)}`);
  }
  return translated;
}

async function viaGoogle(text: string, from: Locale, to: Locale): Promise<string> {
  const params = new URLSearchParams({
    client: "gtx",
    sl: from,
    tl: to,
    dt: "t",
    q: text,
  });
  const res = await fetchWithTimeout(
    `https://translate.googleapis.com/translate_a/single?${params.toString()}`,
  );
  if (!res.ok) throw new Error(`Google Translate HTTP ${res.status}`);
  const data = (await res.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    throw new Error("Google Translate unexpected response");
  }
  const translated = (data[0] as unknown[])
    .map((seg) => (Array.isArray(seg) && typeof seg[0] === "string" ? seg[0] : ""))
    .join("");
  if (!translated.trim()) throw new Error("Google Translate empty response");
  return translated;
}

async function translateChunk(
  text: string,
  from: Locale,
  to: Locale,
): Promise<string> {
  const providers = [viaLibreTranslate, viaMyMemory, viaGoogle];
  let lastError: unknown;
  for (const provider of providers) {
    try {
      const out = await provider(text, from, to);
      // A provider echoing the source back usually means "unsupported" —
      // give the next provider a chance, but accept it if nothing differs.
      if (out.trim() && out.trim() !== text.trim()) return out.trim();
      lastError = new Error("provider returned source text unchanged");
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("translation failed");
}

/** Translate plain text, chunking long input at sentence boundaries. */
export async function translatePlainText(
  text: string,
  from: Locale,
  to: Locale,
): Promise<string> {
  if (from === to || !text.trim()) return text;
  const out: string[] = [];
  for (const chunk of sentenceChunks(text)) {
    out.push(await translateChunk(chunk, from, to));
  }
  return out.join(" ");
}

const PROTECTED_RE =
  /(!\[[^\]]*\]\([^)]*\)|\[[^\]]+\]\([^)]*\)|https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.]+|`[^`]+`)/g;
const TOKEN = (i: number) => `SETUPLACEHOLDER${i}TOKEN`;

async function translateKeepingTokens(
  text: string,
  from: Locale,
  to: Locale,
): Promise<string> {
  const tokens: string[] = [];
  const protectedText = text.replace(PROTECTED_RE, (match) => {
    tokens.push(match);
    return ` ${TOKEN(tokens.length - 1)} `;
  });
  let translated = await translatePlainText(protectedText, from, to);
  tokens.forEach((token, i) => {
    translated = translated.replace(TOKEN(i), token);
  });
  return translated;
}

const LINE_PREFIX_RE = /^(\s*(?:#{1,3}\s+|[-*]\s+|\d+\.\s+|>\s?))/;

/**
 * Translate a Markdown body while preserving its block structure:
 * list/heading/quote markers and links/images/URLs stay untouched.
 */
export async function translateMarkdown(
  markdown: string,
  from: Locale,
  to: Locale,
): Promise<string> {
  if (from === to || !markdown.trim()) return markdown;
  const blocks = markdown.replace(/\r\n/g, "\n").split(/\n{2,}/);
  const out: string[] = [];

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed || trimmed === "---" || trimmed === "***") {
      out.push(block);
      continue;
    }
    const lines = block.split("\n").filter((line) => line.trim().length > 0);
    const structured = lines.every(
      (line) =>
        LINE_PREFIX_RE.test(line) ||
        /^\s*(?:#{1,3}|[-*]|\d+\.|>)/.test(line),
    );
    if (structured && lines.length > 1) {
      const translatedLines: string[] = [];
      for (const line of lines) {
        const prefix = line.match(LINE_PREFIX_RE)?.[0] ?? "";
        const rest = line.slice(prefix.length);
        translatedLines.push(rest ? `${prefix}${await translateKeepingTokens(rest, from, to)}` : line);
      }
      out.push(translatedLines.join("\n"));
      continue;
    }
    if (lines.length === 1 && LINE_PREFIX_RE.test(lines[0])) {
      const prefix = lines[0].match(LINE_PREFIX_RE)?.[0] ?? "";
      const rest = lines[0].slice(prefix.length);
      out.push(rest ? `${prefix}${await translateKeepingTokens(rest, from, to)}` : lines[0]);
      continue;
    }
    out.push(await translateKeepingTokens(lines.join(" "), from, to));
  }
  return out.join("\n\n");
}

export type TranslatableArticle = { title: string; summary: string; body: string };

export async function translateArticleFields(
  article: TranslatableArticle,
  from: Locale,
  to: Locale,
): Promise<TranslatableArticle> {
  const [title, summary, body] = await Promise.all([
    translateKeepingTokens(article.title, from, to),
    translateKeepingTokens(article.summary, from, to),
    translateMarkdown(article.body, from, to),
  ]);
  return { title, summary, body };
}
