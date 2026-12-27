import { slugify } from "@/lib/utils/slug";

export type GuideContentBlock =
  | { type: "heading"; level: 2 | 3; id: string; text: string }
  | { type: "list"; items: string[] }
  | { type: "callout"; text: string }
  | { type: "paragraph"; text: string };

export type InlineSegment = { type: "text"; text: string } | { type: "strong"; text: string };

export type GuideTocItem = { id: string; text: string };

const LIST_PREFIX_RE = /^[-*•]\s+/;
const QUOTE_PREFIX_RE = /^>\s?/;

/**
 * Line-by-line parser for editorial travel guides stored in Supabase.
 * Supports `## ` / `### ` headings, `- ` / `* ` / `• ` bullet lists,
 * `> ` advisor callout quotes, and paragraphs — avoiding the bug where
 * single-newline sections collapsed heading + bullets into one `<h2>`.
 */
export function parseGuideContent(raw: string): GuideContentBlock[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n");
  const blocks: GuideContentBlock[] = [];
  const usedIds = new Map<string, number>();

  let paragraphBuffer: string[] = [];
  let listBuffer: string[] = [];
  let calloutBuffer: string[] = [];

  const uniqueHeadingId = (text: string): string => {
    const base = slugify(text) || "seccion";
    const count = usedIds.get(base) ?? 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  const flushParagraph = () => {
    if (paragraphBuffer.length > 0) {
      blocks.push({ type: "paragraph", text: paragraphBuffer.join(" ") });
      paragraphBuffer = [];
    }
  };

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: "list", items: listBuffer });
      listBuffer = [];
    }
  };

  const flushCallout = () => {
    if (calloutBuffer.length > 0) {
      blocks.push({ type: "callout", text: calloutBuffer.join(" ") });
      calloutBuffer = [];
    }
  };

  const flushAll = () => {
    flushParagraph();
    flushList();
    flushCallout();
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushAll();
      continue;
    }

    if (line.startsWith("### ")) {
      flushAll();
      const text = line.slice(4).trim();
      if (text) {
        blocks.push({ type: "heading", level: 3, id: uniqueHeadingId(text), text });
      }
      continue;
    }

    if (line.startsWith("## ")) {
      flushAll();
      const text = line.slice(3).trim();
      if (text) {
        blocks.push({ type: "heading", level: 2, id: uniqueHeadingId(text), text });
      }
      continue;
    }

    if (LIST_PREFIX_RE.test(line)) {
      flushParagraph();
      flushCallout();
      const item = line.replace(LIST_PREFIX_RE, "").trim();
      if (item) listBuffer.push(item);
      continue;
    }

    if (QUOTE_PREFIX_RE.test(line)) {
      flushParagraph();
      flushList();
      const quoteText = line.replace(QUOTE_PREFIX_RE, "").trim();
      if (quoteText) calloutBuffer.push(quoteText);
      continue;
    }

    flushList();
    flushCallout();
    paragraphBuffer.push(line);
  }

  flushAll();
  return blocks;
}

/**
 * Splits text containing `**bold**` markers into safe React segments
 * without using `dangerouslySetInnerHTML`.
 */
export function parseInlineSegments(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", text: text.slice(lastIndex, match.index) });
    }
    segments.push({ type: "strong", text: match[1] });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", text: text.slice(lastIndex) });
  }

  return segments.length > 0 ? segments : [{ type: "text", text }];
}

/**
 * Extracts level-2 headings for the sticky Table of Contents.
 */
export function extractTocItems(blocks: GuideContentBlock[]): GuideTocItem[] {
  return blocks
    .filter(
      (block): block is Extract<GuideContentBlock, { type: "heading" }> =>
        block.type === "heading" && block.level === 2,
    )
    .map(({ id, text }) => ({ id, text }));
}

/**
 * Estimates realistic reading time in minutes (190 words/min for Spanish editorial prose).
 */
export function estimateReadingTimeMin(content: string): number {
  const words = content
    .replace(/[#>*_`~-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 190));
}
