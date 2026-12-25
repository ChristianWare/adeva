/** Formatted text Dionna writes in the admin (an event's "More about it"):
 *  paragraphs, headings (h2 to h6, never h1: the page has its own), bold,
 *  italic, bullet and numbered lists, and links.
 *
 *  It's saved as a small tree, the editor's own shape, not as HTML: the
 *  server keeps only the parts named here (cleanDoc) and the page draws
 *  them as real elements (components/shared/RichText), so nothing typed or
 *  pasted can put other code on the site. */

export type RichMark =
  | { type: "bold" }
  | { type: "italic" }
  | { type: "link"; attrs: { href: string } };

export type RichText = { type: "text"; text: string; marks?: RichMark[] };
export type RichBreak = { type: "hardBreak" };
export type RichInline = RichText | RichBreak;

export type RichParagraph = { type: "paragraph"; content?: RichInline[] };
export type RichHeading = {
  type: "heading";
  attrs: { level: 2 | 3 | 4 | 5 | 6 };
  content?: RichInline[];
};
export type RichListItem = { type: "listItem"; content: RichBlock[] };
export type RichList = {
  type: "bulletList" | "orderedList";
  content: RichListItem[];
};
export type RichBlock = RichParagraph | RichHeading | RichList;
export type RichDoc = { type: "doc"; content: RichBlock[] };

export const EMPTY_DOC: RichDoc = { type: "doc", content: [] };

/** The heading sizes the editor offers, with the names she sees. */
export const HEADING_LEVELS = [2, 3, 4, 5, 6] as const;

/** Most text an event's "More about it" can hold. */
export const MAX_RICH_CHARS = 12_000;
const MAX_NODES = 900;
const MAX_DEPTH = 6;

type Loose = Record<string, unknown>;
const isObj = (v: unknown): v is Loose =>
  !!v && typeof v === "object" && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** A link she can add: a web page, an email or a text line. Anything else
 *  (javascript:, data:) is dropped and the words stay as plain text. */
export function safeHref(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const href = v.trim().slice(0, 500);
  if (/^(https?:\/\/|mailto:|sms:|tel:)/i.test(href)) return href;
  // A page on this site.
  if (/^\/[^/\\]/.test(href) || href === "/") return href;
  return null;
}

/** Keeps only what the editor can make. Anything else in what was sent is
 *  left out, so this is safe to call on whatever the browser posts. */
export function cleanDoc(v: unknown): RichDoc {
  let nodes = 0;
  let chars = 0;

  const marks = (v: unknown): RichMark[] => {
    const out: RichMark[] = [];
    for (const m of list(v)) {
      if (!isObj(m)) continue;
      if (m.type === "bold" && !out.some((x) => x.type === "bold")) {
        out.push({ type: "bold" });
      } else if (m.type === "italic" && !out.some((x) => x.type === "italic")) {
        out.push({ type: "italic" });
      } else if (m.type === "link" && !out.some((x) => x.type === "link")) {
        const href = safeHref(isObj(m.attrs) ? m.attrs.href : null);
        if (href) out.push({ type: "link", attrs: { href } });
      }
    }
    return out;
  };

  const inline = (v: unknown): RichInline[] => {
    const out: RichInline[] = [];
    for (const n of list(v)) {
      if (!isObj(n) || nodes >= MAX_NODES) continue;
      if (n.type === "hardBreak") {
        nodes++;
        out.push({ type: "hardBreak" });
      } else if (n.type === "text" && typeof n.text === "string" && n.text) {
        const text = n.text.slice(0, Math.max(0, MAX_RICH_CHARS - chars));
        if (!text) continue;
        nodes++;
        chars += text.length;
        const m = marks(n.marks);
        out.push(
          m.length ? { type: "text", text, marks: m } : { type: "text", text },
        );
      }
    }
    return out;
  };

  const blocks = (v: unknown, depth: number): RichBlock[] => {
    const out: RichBlock[] = [];
    if (depth > MAX_DEPTH) return out;
    for (const n of list(v)) {
      if (!isObj(n) || nodes >= MAX_NODES) continue;
      nodes++;
      if (n.type === "paragraph") {
        const content = inline(n.content);
        out.push(
          content.length
            ? { type: "paragraph", content }
            : { type: "paragraph" },
        );
      } else if (n.type === "heading") {
        const raw = isObj(n.attrs) ? Number(n.attrs.level) : 2;
        // An h1 (the page's own title is the only one) becomes an h2.
        const level = (HEADING_LEVELS as readonly number[]).includes(raw)
          ? (raw as RichHeading["attrs"]["level"])
          : 2;
        const content = inline(n.content);
        if (content.length)
          out.push({ type: "heading", attrs: { level }, content });
      } else if (n.type === "bulletList" || n.type === "orderedList") {
        const items: RichListItem[] = [];
        for (const item of list(n.content)) {
          if (!isObj(item) || item.type !== "listItem") continue;
          const content = blocks(item.content, depth + 1);
          if (content.length) items.push({ type: "listItem", content });
        }
        if (items.length) out.push({ type: n.type, content: items });
      }
    }
    return out;
  };

  const content = isObj(v) && v.type === "doc" ? blocks(v.content, 0) : [];
  // Empty paragraphs at the very start and end are only spare Enters.
  const blank = (b: RichBlock) => b.type === "paragraph" && !b.content;
  while (content.length && blank(content[0])) content.shift();
  while (content.length && blank(content[content.length - 1])) content.pop();
  return { type: "doc", content };
}

const inlineText = (content: RichInline[] | undefined) =>
  (content ?? []).map((n) => (n.type === "text" ? n.text : " ")).join("");

function blockTexts(blocks: RichBlock[], out: string[]) {
  for (const b of blocks) {
    if (b.type === "paragraph" || b.type === "heading") {
      const text = inlineText(b.content).replace(/\s+/g, " ").trim();
      if (text) out.push(text);
    } else {
      for (const item of b.content) blockTexts(item.content, out);
    }
  }
  return out;
}

/** The words alone, one entry per paragraph, heading or list item. */
export const docParagraphs = (doc: RichDoc) => blockTexts(doc.content, []);

export const isEmptyDoc = (doc: RichDoc) => docParagraphs(doc).length === 0;

/** Plain paragraphs (how "More about it" used to be saved) as a doc. */
export function docFromParagraphs(paragraphs: string[]): RichDoc {
  return {
    type: "doc",
    content: paragraphs
      .map((p) => p.trim())
      .filter(Boolean)
      .map((text) => ({
        type: "paragraph",
        content: [{ type: "text", text }],
      })),
  };
}

/* ---------- The wording rule ---------- */

/** This site never says "cure", "treat", "heal" or "diagnose" (see
 *  lib/legal.ts). "Health" and "healthy" are fine. */
const CLAIM_WORDS =
  /\b(cur(?:e|es|ed|ing)|treat(?:s|ed|ing|ment|ments)?|heal(?:s|ed|ing|er|ers)?|diagnos(?:e|es|ed|is|ing|tic))\b/gi;

/** The words in the text that the site's wording rule leaves out, each
 *  once, as typed. Empty when there are none. */
export function claimWords(text: string): string[] {
  const seen = new Map<string, string>();
  for (const m of text.matchAll(CLAIM_WORDS)) {
    const key = m[0].toLowerCase();
    if (!seen.has(key)) seen.set(key, m[0]);
  }
  return [...seen.values()];
}

/* ---------- Pasted plain text ---------- */

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** **bold** and *italic* inside a line. */
const inlineMarkdown = (s: string) =>
  escapeHtml(s)
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

/** True when pasted plain text is written like an AI chat's copy button
 *  gives it: "## Heading" lines or "- item" lists. */
export const looksLikeMarkdown = (text: string) =>
  /^\s{0,3}#{1,6}\s+\S/m.test(text) ||
  (text.match(/^\s{0,3}(?:[-*•]|\d{1,2}[.)])\s+\S/gm) ?? []).length >= 2;

/** That kind of plain text as simple HTML for the editor to read: "#"
 *  lines become headings (h1 becomes h2), "-" and "1." lines become
 *  lists, and the rest paragraphs. */
export function markdownToHtml(text: string): string {
  const out: string[] = [];
  let para: string[] = [];
  let listTag: "ul" | "ol" | null = null;

  const endPara = () => {
    if (para.length) out.push(`<p>${inlineMarkdown(para.join(" "))}</p>`);
    para = [];
  };
  const endList = () => {
    if (listTag) out.push(`</${listTag}>`);
    listTag = null;
  };

  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      endPara();
      endList();
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const numbered = /^\d{1,2}[.)]\s+(.*)$/.exec(line);
    if (heading) {
      endPara();
      endList();
      const level = Math.min(6, Math.max(2, heading[1].length));
      out.push(
        `<h${level}>${inlineMarkdown(heading[2].replace(/\s+#+$/, ""))}</h${level}>`,
      );
    } else if (bullet || numbered) {
      endPara();
      const tag = bullet ? "ul" : "ol";
      if (listTag !== tag) {
        endList();
        out.push(`<${tag}>`);
        listTag = tag;
      }
      out.push(`<li><p>${inlineMarkdown((bullet ?? numbered)![1])}</p></li>`);
    } else {
      endList();
      para.push(line);
    }
  }
  endPara();
  endList();
  return out.join("");
}
