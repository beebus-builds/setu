/**
 * Article body blocks ⇄ Markdown. The editor works with blocks; storage and
 * rendering stay plain Markdown so the whole publishing pipeline is unchanged.
 */

export type BlockType =
  | "paragraph"
  | "heading2"
  | "heading3"
  | "quote"
  | "callout"
  | "list"
  | "image"
  | "divider";

export type Block = {
  id: string;
  type: BlockType;
  text: string;
  url?: string;
  alt?: string;
  caption?: string;
};

let counter = 0;
export function newBlockId(): string {
  counter += 1;
  return `b${Date.now().toString(36)}-${counter}`;
}

const CALLOUT_PREFIX = "> **Note:** ";

export function parseBlocks(markdown: string): Block[] {
  const source = markdown.trim();
  if (!source) return [{ id: newBlockId(), type: "paragraph", text: "" }];

  const chunks = source.split(/\n{2,}/).map((chunk) => chunk.trim()).filter(Boolean);
  const blocks: Block[] = [];

  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((line) => line.trimEnd()).filter((line) => line.trim().length > 0);
    if (lines.length === 0) continue;
    const first = lines[0];

    if (lines.length === 1 && (first === "---" || first === "***")) {
      blocks.push({ id: newBlockId(), type: "divider", text: "" });
      continue;
    }

    const image = first.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (lines.length === 1 && image) {
      blocks.push({ id: newBlockId(), type: "image", text: "", url: image[2], alt: image[1] });
      continue;
    }

    if (lines.length === 1 && first.startsWith("### ")) {
      blocks.push({ id: newBlockId(), type: "heading3", text: first.slice(4).trim() });
      continue;
    }
    if (lines.length === 1 && (first.startsWith("## ") || first.startsWith("# "))) {
      blocks.push({ id: newBlockId(), type: "heading2", text: first.replace(/^#{1,2}\s+/, "").trim() });
      continue;
    }

    if (lines.every((line) => line.startsWith("> "))) {
      const stripped = lines.map((line) => line.slice(2));
      if (stripped[0].startsWith("**Note:**")) {
        const text = [stripped[0].slice("**Note:**".length).trim(), ...stripped.slice(1)]
          .filter(Boolean)
          .join("\n");
        blocks.push({ id: newBlockId(), type: "callout", text });
      } else {
        blocks.push({ id: newBlockId(), type: "quote", text: stripped.join("\n") });
      }
      continue;
    }

    if (lines.every((line) => /^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line))) {
      const text = lines.map((line) => line.replace(/^[-*]\s+/, "").replace(/^\d+\.\s+/, "")).join("\n");
      blocks.push({ id: newBlockId(), type: "list", text });
      continue;
    }

    // An image chunk may be followed by an italic caption chunk on parse of
    // the next iteration; plain paragraphs keep their line breaks.
    blocks.push({ id: newBlockId(), type: "paragraph", text: lines.join("\n") });
  }

  // Fold "*caption*" paragraphs directly after an image into that image block.
  for (let i = blocks.length - 1; i > 0; i -= 1) {
    const current = blocks[i];
    const previous = blocks[i - 1];
    if (
      current.type === "paragraph" &&
      previous.type === "image" &&
      /^\*[^*]+\*$/.test(current.text.trim())
    ) {
      previous.caption = current.text.trim().replace(/^\*|\*$/g, "");
      blocks.splice(i, 1);
    }
  }

  return blocks.length ? blocks : [{ id: newBlockId(), type: "paragraph", text: "" }];
}

export function serializeBlocks(blocks: Block[]): string {
  const chunks: string[] = [];
  for (const block of blocks) {
    const text = block.text.trim();
    switch (block.type) {
      case "divider":
        chunks.push("---");
        break;
      case "heading2":
        if (text) chunks.push(`## ${text}`);
        break;
      case "heading3":
        if (text) chunks.push(`### ${text}`);
        break;
      case "quote":
        if (text) chunks.push(text.split("\n").map((line) => `> ${line}`).join("\n"));
        break;
      case "callout":
        if (text) {
          const lines = text.split("\n").filter(Boolean);
          chunks.push(
            [CALLOUT_PREFIX + lines[0], ...lines.slice(1).map((line) => `> ${line}`)].join("\n"),
          );
        }
        break;
      case "list":
        if (text) chunks.push(text.split("\n").map((line) => `- ${line.trim()}`).filter((line) => line !== "-").join("\n"));
        break;
      case "image":
        if (block.url?.trim()) {
          chunks.push(`![${block.alt?.trim() ?? ""}](${block.url.trim()})`);
          if (block.caption?.trim()) chunks.push(`*${block.caption.trim()}*`);
        }
        break;
      default:
        if (text) chunks.push(text);
    }
  }
  return chunks.join("\n\n");
}

export function blockWordCount(blocks: Block[]): number {
  const text = blocks.map((block) => block.text).join(" ");
  return text.trim().split(/\s+/).filter(Boolean).length;
}
