/**
 * Pure scoring helpers for search + recommendations. No DB access here so the
 * ranking logic can be unit-tested with synthetic articles.
 */

export type SearchDoc = {
  title: string;
  summary: string;
  body: string;
  topicNames: string[];
  tagNames: string[];
  authorName: string;
  otherTitles?: string[];
};

export type RelatedDoc = {
  topicId: string | null;
  tagIds: string[];
  authorId: string;
  publishedAt: Date;
  views: number;
  hasLocale: boolean;
};

/** Lowercase + strip Latin diacritics (ä→a, é→e, ß→ss). Devanagari combining
 *  signs live outside the 0300–036F block and are preserved. */
export function fold(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .normalize("NFC");
}

export function tokenize(query: string): string[] {
  const folded = fold(query);
  const tokens = folded.match(/[\p{L}\p{N}]+/gu) ?? [];
  return tokens.filter((token) => token.length >= 2 || tokens.length === 1);
}

function editDistance(a: string, b: string, cap = 2): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  const rows = a.length + 1;
  const cols = b.length + 1;
  let prev = Array.from({ length: cols }, (_, j) => j);
  for (let i = 1; i < rows; i += 1) {
    const curr = [i];
    let best = i;
    for (let j = 1; j < cols; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < best) best = curr[j];
    }
    if (best > cap) return cap + 1;
    prev = curr;
  }
  return prev[b.length];
}

/** 0 = no match, 1 = fuzzy, 2 = prefix, 3 = exact token, 4 = substring. */
export function tokenMatch(queryToken: string, fieldTokens: Set<string>, foldedField: string): number {
  if (foldedField.includes(queryToken)) return fieldTokens.has(queryToken) ? 3 : 4;
  for (const token of fieldTokens) {
    if (token.startsWith(queryToken)) return 2;
  }
  if (queryToken.length >= 4) {
    const maxDistance = queryToken.length >= 7 ? 2 : 1;
    for (const token of fieldTokens) {
      if (Math.abs(token.length - queryToken.length) > maxDistance) continue;
      if (editDistance(queryToken, token, maxDistance) <= maxDistance) return 1;
    }
  }
  return 0;
}

function fieldTokens(foldedField: string): Set<string> {
  return new Set(foldedField.match(/[\p{L}\p{N}]+/gu) ?? []);
}

function bestTokenScore(
  queryTokens: string[],
  fields: { folded: string; tokens: Set<string>; exact: number; prefix: number; fuzzy: number }[],
): { perToken: number[]; total: number } {
  const perToken = queryTokens.map((queryToken) => {
    let best = 0;
    for (const field of fields) {
      const kind = tokenMatch(queryToken, field.tokens, field.folded);
      if (kind === 3) best = Math.max(best, field.exact);
      else if (kind === 4) best = Math.max(best, field.exact * 0.8);
      else if (kind === 2) best = Math.max(best, field.prefix);
      else if (kind === 1) best = Math.max(best, field.fuzzy);
    }
    return Math.round(best);
  });
  return { perToken, total: perToken.reduce((sum, value) => sum + value, 0) };
}

/**
 * Score a document against the query. Every query token must match somewhere
 * (AND semantics, fuzzy counts as a match). Returns 0 when it does not.
 */
export function scoreSearch(doc: SearchDoc, query: string): number {
  const tokens = tokenize(query);
  if (tokens.length === 0) return 0;

  const title = fold(doc.title);
  const summary = fold(doc.summary);
  const body = fold(doc.body);
  const fields = [
    { folded: title, tokens: fieldTokens(title), exact: 30, prefix: 16, fuzzy: 10 },
    { folded: summary, tokens: fieldTokens(summary), exact: 14, prefix: 8, fuzzy: 5 },
    { folded: body, tokens: fieldTokens(body), exact: 3, prefix: 2, fuzzy: 1 },
    {
      folded: fold(doc.tagNames.join(" ")),
      tokens: fieldTokens(fold(doc.tagNames.join(" "))),
      exact: 22,
      prefix: 12,
      fuzzy: 8,
    },
    {
      folded: fold(doc.topicNames.join(" ")),
      tokens: fieldTokens(fold(doc.topicNames.join(" "))),
      exact: 16,
      prefix: 9,
      fuzzy: 6,
    },
    {
      folded: fold(doc.authorName),
      tokens: fieldTokens(fold(doc.authorName)),
      exact: 12,
      prefix: 7,
      fuzzy: 5,
    },
  ];

  const { perToken, total } = bestTokenScore(tokens, fields);
  if (perToken.some((value) => value === 0)) return 0;

  let score = total;
  const phrase = tokens.join(" ");
  if (tokens.length > 1) {
    if (title.includes(phrase)) score += 60;
    else if (summary.includes(phrase)) score += 30;
    else if (body.includes(phrase)) score += 8;
  }
  for (const other of doc.otherTitles ?? []) {
    if (other && fold(other).includes(phrase)) score += 20;
  }
  // Small body-frequency bonus so long exact matches outrank passing mentions.
  const bodyHits = tokens.reduce((count, token) => count + (body.split(token).length - 1), 0);
  score += Math.min(9, bodyHits);
  return score;
}

/** Tags/topic names the query actually matched (for result chips). */
export function matchedTerms(doc: SearchDoc, query: string): string[] {
  const tokens = tokenize(query);
  const matched: string[] = [];
  const check = (term: string) => {
    const foldedTerm = fold(term);
    const termTokens = fieldTokens(foldedTerm);
    if (tokens.some((token) => tokenMatch(token, termTokens, foldedTerm) > 0)) matched.push(term);
  };
  doc.tagNames.forEach(check);
  doc.topicNames.forEach(check);
  return [...new Set(matched)].slice(0, 4);
}

/** Short body excerpt centred on the first matching token. */
export function makeSnippet(body: string, query: string, radius = 90): string {
  const plain = body.replace(/[#>*_`~-]/g, " ").replace(/\s+/g, " ").trim();
  const foldedBody = fold(plain);
  let index = -1;
  for (const token of tokenize(query)) {
    const found = foldedBody.indexOf(token);
    if (found >= 0 && (index === -1 || found < index)) index = found;
  }
  if (index === -1) return plain.slice(0, radius * 2).trim();
  const start = Math.max(0, index - radius);
  const end = Math.min(plain.length, index + radius);
  return `${start > 0 ? "…" : ""}${plain.slice(start, end).trim()}${end < plain.length ? "…" : ""}`;
}

export type Segment = { text: string; highlight: boolean };

/** Split text into plain/highlighted segments for exact token + phrase hits. */
export function highlightSegments(text: string, query: string): Segment[] {
  const tokens = tokenize(query);
  if (tokens.length === 0 || !text) return [{ text, highlight: false }];

  const folded = fold(text);
  const ranges: { start: number; end: number }[] = [];
  const phrase = tokens.join(" ");
  const phraseIndex = folded.indexOf(phrase);
  if (phraseIndex >= 0) ranges.push({ start: phraseIndex, end: phraseIndex + phrase.length });
  for (const token of tokens) {
    let from = 0;
    for (;;) {
      const found = folded.indexOf(token, from);
      if (found === -1) break;
      ranges.push({ start: found, end: found + token.length });
      from = found + token.length;
    }
  }
  if (ranges.length === 0) return [{ text, highlight: false }];

  ranges.sort((a, b) => a.start - b.start);
  const merged: { start: number; end: number }[] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else merged.push({ ...range });
  }

  const segments: Segment[] = [];
  let cursor = 0;
  for (const range of merged) {
    if (range.start > cursor) segments.push({ text: text.slice(cursor, range.start), highlight: false });
    segments.push({ text: text.slice(range.start, range.end), highlight: true });
    cursor = range.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), highlight: false });
  return segments;
}

/** “Did you mean” candidates: vocabulary words within edit distance 2. */
export function suggestTerms(query: string, vocabulary: string[]): string[] {
  const tokens = tokenize(query);
  const vocab = [...new Set(vocabulary.map((word) => fold(word)).filter((word) => word.length >= 4))];
  const suggestions: string[] = [];
  for (const token of tokens) {
    if (token.length < 4 || vocab.includes(token)) continue;
    let best: string | null = null;
    let bestDistance = 3;
    for (const word of vocab) {
      const distance = editDistance(token, word, 2);
      if (distance < bestDistance) {
        best = word;
        bestDistance = distance;
        best = word;
      }
    }
    if (best && bestDistance <= 2) suggestions.push(best);
  }
  return suggestions.slice(0, 3);
}

/** Recommendation score: topic, shared tags, author, recency, popularity. */
export function scoreRelated(seed: RelatedDoc, candidate: RelatedDoc, now: Date): number {
  let score = 0;
  if (seed.topicId && candidate.topicId === seed.topicId) score += 50;
  const sharedTags = candidate.tagIds.filter((id) => seed.tagIds.includes(id)).length;
  score += Math.min(3, sharedTags) * 25;
  if (candidate.authorId === seed.authorId) score += 15;

  const ageDays = Math.max(0, (now.getTime() - candidate.publishedAt.getTime()) / 86_400_000);
  if (ageDays <= 30) score += 15;
  else if (ageDays <= 90) score += 8;
  else if (ageDays <= 365) score += 4;

  score += Math.min(10, Math.round(Math.log10(candidate.views + 1) * 3));
  if (candidate.hasLocale) score += 5;
  return score;
}
