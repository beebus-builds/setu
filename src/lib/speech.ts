/**
 * Pure helpers for read-aloud. Kept free of DOM types so they can be unit
 * tested in Node and reused by the client component.
 *
 * Why chunking matters: browsers (especially Chrome) silently cut off very
 * long single utterances after ~15 seconds, and reading a whole article as
 * one flat block sounds robotic. Splitting into sentence-sized utterances
 * keeps playback reliable and lets each sentence land with natural pacing.
 */

export type VoiceLike = {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
};

/**
 * Pick the most natural-sounding installed voice for a BCP-47 tag.
 * Exact-language voices win first, then well-known high-quality voice
 * families (Google, Microsoft Neural/Natural), while robotic fallback
 * engines (e.g. eSpeak) are heavily penalised.
 */
export function pickVoice<T extends VoiceLike>(
  voices: readonly T[],
  langTag: string,
): T | undefined {
  const wanted = langTag.toLowerCase();
  const base = wanted.split("-")[0];
  let best: T | undefined;
  let bestScore = -Infinity;

  for (const voice of voices) {
    const lang = (voice.lang ?? "").toLowerCase();
    if (!lang) continue;
    let score = 0;
    if (lang === wanted) score += 100;
    else if (lang.startsWith(`${base}-`) || lang === base) score += 60;
    else continue;

    const name = voice.name.toLowerCase();
    if (name.includes("google")) score += 30;
    if (name.includes("microsoft") || name.includes("neural") || name.includes("natural")) {
      score += 25;
    }
    if (name.includes("premium") || name.includes("enhanced")) score += 15;
    if (name.includes("espeak")) score -= 60;
    if (voice.localService) score += 5;
    if (voice.default) score += 2;

    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return best;
}

const SENTENCE_RE = /[^.!?।…]+(?:[.!?।…]+["'”’)\]]*)?|[^.!?।…]+$/g;

/** Split one paragraph into sentences (works for Latin and Devanagari text). */
export function splitSentences(paragraph: string): string[] {
  const matches = paragraph.match(SENTENCE_RE) ?? [];
  return matches.map((s) => s.trim()).filter(Boolean);
}

/**
 * Turn article text into utterance-sized chunks (<= maxChars), grouped from
 * whole sentences so pauses fall where a human reader would breathe.
 * Paragraph breaks always start a fresh chunk.
 */
export function splitSpeechChunks(text: string, maxChars = 180): string[] {
  const chunks: string[] = [];
  let current = "";

  const flush = () => {
    if (current.trim()) chunks.push(current.trim());
    current = "";
  };

  const pushLong = (sentence: string) => {
    // A single sentence longer than the cap: break at word boundaries.
    let rest = sentence;
    while (rest.length > maxChars) {
      const cut = rest.lastIndexOf(" ", maxChars);
      const piece = cut > 40 ? rest.slice(0, cut) : rest.slice(0, maxChars);
      chunks.push(piece.trim());
      rest = rest.slice(piece.length).trimStart();
    }
    if (rest) current = rest;
  };

  for (const paragraph of text.split(/\n{2,}/)) {
    flush();
    for (const sentence of splitSentences(paragraph)) {
      if (sentence.length > maxChars) {
        flush();
        pushLong(sentence);
        continue;
      }
      if (current && `${current} ${sentence}`.length > maxChars) flush();
      current = current ? `${current} ${sentence}` : sentence;
    }
    flush();
  }
  flush();
  return chunks.filter(Boolean);
}

/** Strip the small Markdown subset used by articles, keeping paragraph breaks. */
export function stripMarkdownForSpeech(markdown: string): string {
  return markdown
    .replace(/\r\n/g, "\n")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/(\*\*|__|\*|_)/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
