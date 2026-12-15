/**
 * A deliberately small, dependency-free Markdown renderer for article bodies.
 *
 * Editors write plain text with a safe subset of Markdown. Everything is
 * HTML-escaped first, so no raw HTML from the database can ever reach the page.
 */

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);
}

function inline(text: string) {
  let out = text;

  // Images — only http(s), site-relative or inline data images.
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (match, alt: string, src: string) => {
    const safe = /^(https?:\/\/|\/|data:image\/)/i.test(src);
    return safe ? `<img src="${src}" alt="${alt}" loading="lazy" />` : alt;
  });

  // Links — only http(s), mailto and site-relative targets.
  out = out.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g,
    (match, label: string, href: string, title?: string) => {
      const safe = /^(https?:\/\/|mailto:|\/)/i.test(href);
      if (!safe) return label;
      const titleAttr = title ? ` title="${title}"` : "";
      return `<a href="${href}"${titleAttr} rel="noopener noreferrer">${label}</a>`;
    },
  );

  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,!?;:)]|$)/g, "$1<em>$2</em>");
  out = out.replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,!?;:)]|$)/g, "$1<em>$2</em>");

  return out;
}

export function renderMarkdown(markdown: string): string {
  const source = escapeHtml(markdown.replace(/\r\n/g, "\n").trim());
  if (!source) return "";

  const blocks = source.split(/\n{2,}/);
  const html: string[] = [];

  for (const block of blocks) {
    const lines = block.split("\n").filter((line) => line.trim().length > 0);
    if (lines.length === 0) continue;

    if (lines.every((line) => /^[-*]\s+/.test(line))) {
      const items = lines
        .map((line) => `<li>${inline(line.replace(/^[-*]\s+/, ""))}</li>`)
        .join("");
      html.push(`<ul>${items}</ul>`);
      continue;
    }

    if (lines.every((line) => /^\d+\.\s+/.test(line))) {
      const items = lines
        .map((line) => `<li>${inline(line.replace(/^\d+\.\s+/, ""))}</li>`)
        .join("");
      html.push(`<ol>${items}</ol>`);
      continue;
    }

    if (lines.every((line) => line.startsWith("&gt; "))) {
      const quote = lines.map((line) => inline(line.slice(5))).join("<br />");
      html.push(`<blockquote><p>${quote}</p></blockquote>`);
      continue;
    }

    if (lines.length === 1) {
      const line = lines[0];
      if (line === "---" || line === "***") {
        html.push("<hr />");
        continue;
      }
      if (/^###\s+/.test(line)) {
        html.push(`<h3>${inline(line.replace(/^###\s+/, ""))}</h3>`);
        continue;
      }
      if (/^##\s+/.test(line)) {
        html.push(`<h2>${inline(line.replace(/^##\s+/, ""))}</h2>`);
        continue;
      }
      if (/^#\s+/.test(line)) {
        html.push(`<h2>${inline(line.replace(/^#\s+/, ""))}</h2>`);
        continue;
      }
    }

    html.push(`<p>${lines.map(inline).join("<br />")}</p>`);
  }

  return html.join("\n");
}

/** Strip Markdown for meta descriptions and excerpt previews. */export function toPlainText(markdown: string, maxLength = 200) {
  const text = markdown
    .replace(/[#>*_`]/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trimEnd()}…`;
}

export function readingMinutes(markdown: string) {
  const words = markdown.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/**
 * Sources the newsroom lists at the foot of a story.
 *
 * Editors end a body with a heading — "Sources", "स्रोत" or "Quellen" — and a
 * list of references. We lift that block out of the body so the article page
 * can set it as its own ruled section instead of a second H2 in the prose.
 */
const SOURCE_HEADINGS = /^#{1,3}\s+(sources?|references?|स्रोत(?:हरू)?|quellen|belege)\s*:?\s*$/i;

export function splitSources(markdown: string): { body: string; sources: string } {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");

  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (!SOURCE_HEADINGS.test(lines[index].trim())) continue;
    const sources = lines.slice(index + 1).join("\n").trim();
    if (!sources) continue;
    return { body: lines.slice(0, index).join("\n").trim(), sources };
  }

  return { body: markdown, sources: "" };
}
