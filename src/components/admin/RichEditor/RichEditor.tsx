"use client";

import { useEffect, useId, useState } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  HEADING_LEVELS,
  MAX_RICH_CHARS,
  claimWords,
  cleanDoc,
  docParagraphs,
  looksLikeMarkdown,
  markdownToHtml,
  safeHref,
  type RichDoc,
} from "@/lib/richText";
import rich from "@/components/shared/RichText/RichText.module.css";
import ui from "../ui.module.css";
import styles from "./RichEditor.module.css";

/** A small word-processor box for longer text (an event's "More about
 *  it"): headings, bold, italic, lists and links, and nothing else, so
 *  every page keeps the site's look. Pasting from a document or an AI chat
 *  keeps its headings, lists and bold and drops the rest (fonts, colors,
 *  sizes); a pasted h1 becomes a Heading 2.
 *
 *  The value is the editor's own tree (lib/richText.ts). The server cleans
 *  it again when it's saved. */

type Level = (typeof HEADING_LEVELS)[number];

const STYLES: { value: "p" | `h${Level}`; label: string }[] = [
  { value: "p", label: "Paragraph" },
  { value: "h2", label: "Heading (large)" },
  { value: "h3", label: "Heading (medium)" },
  { value: "h4", label: "Heading (small)" },
  { value: "h5", label: "Subheading" },
  { value: "h6", label: "Small caps label" },
];

export default function RichEditor({
  label,
  hideLabel,
  hint,
  invalid,
  value,
  onChange,
  disabled,
}: {
  label: string;
  /** When the card it sits in already says it: kept for screen readers. */
  hideLabel?: boolean;
  hint?: string;
  /** Needs filling in: a red edge, like the other fields. */
  invalid?: boolean;
  value: RichDoc;
  onChange: (doc: RichDoc) => void;
  disabled?: boolean;
}) {
  const id = useId();
  // The link box, open under the toolbar.
  const [link, setLink] = useState<string | null>(null);
  const [linkError, setLinkError] = useState("");

  const editor = useEditor({
    // Drawn in the browser only: the admin's pages are, too.
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [...HEADING_LEVELS] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https", "mailto", "sms", "tel"],
        },
        // Not offered: the page has no look for them.
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: `${rich.rich} ${styles.page}`,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": `${id}-label`,
      },
      // The page's own title is its only h1.
      transformPastedHTML: (html) =>
        html.replace(/<(\/?)h1(?=[\s>])/gi, "<$1h2"),
      // Plain text written like an AI chat copies it ("## Heading",
      // "- item"): read it as headings and lists.
      handlePaste: (view, event) => {
        const data = event.clipboardData;
        if (!data || data.getData("text/html")) return false;
        const text = data.getData("text/plain");
        if (!text || !looksLikeMarkdown(text)) return false;
        event.preventDefault();
        view.pasteHTML(markdownToHtml(text));
        return true;
      },
    },
    onUpdate: ({ editor }) => onChange(cleanDoc(editor.getJSON())),
  });

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [editor, disabled]);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            style: (HEADING_LEVELS.find((l) =>
              e.isActive("heading", { level: l }),
            )
              ? (`h${HEADING_LEVELS.find((l) => e.isActive("heading", { level: l }))}` as const)
              : "p") as (typeof STYLES)[number]["value"],
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            bullets: e.isActive("bulletList"),
            numbers: e.isActive("orderedList"),
            link: e.isActive("link"),
            href: (e.getAttributes("link").href as string | undefined) ?? "",
          }
        : null,
  });

  const words = docParagraphs(value);
  const length = words.join(" ").length;
  const claims = claimWords(words.join(" "));

  const setStyle = (v: (typeof STYLES)[number]["value"]) => {
    if (!editor) return;
    const chain = editor.chain().focus();
    if (v === "p") chain.setParagraph().run();
    else chain.setHeading({ level: Number(v.slice(1)) as Level }).run();
  };

  const saveLink = () => {
    if (!editor || link === null) return;
    const typed = link.trim();
    if (!typed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      setLink(null);
      return;
    }
    const href = safeHref(
      /^(https?:|mailto:|sms:|tel:|\/)/i.test(typed)
        ? typed
        : `https://${typed}`,
    );
    if (!href) {
      setLinkError("That doesn't look like a web address.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setLink(null);
  };

  const tool = (
    name: string,
    on: boolean | undefined,
    run: () => void,
    face: React.ReactNode,
  ) => (
    // The span carries the tooltip: its name, shown above it on hover.
    <span className={styles.tip} data-tip={name}>
      <button
        type='button'
        className={`${styles.tool} ${on ? styles.toolOn : ""}`}
        aria-label={name}
        aria-pressed={Boolean(on)}
        disabled={disabled || !editor}
        // Keep the words selected while the button is pressed.
        onMouseDown={(e) => e.preventDefault()}
        onClick={run}
      >
        {face}
      </button>
    </span>
  );

  return (
    <div className={`${ui.field} ${ui.wide}`}>
      <span className={hideLabel ? styles.hidden : ui.label} id={`${id}-label`}>
        {label}
      </span>

      <div
        className={styles.box}
        data-disabled={disabled || undefined}
        aria-invalid={invalid || undefined}
        tabIndex={invalid ? -1 : undefined}
      >
        <div className={styles.bar} role='toolbar' aria-label='Formatting'>
          <span className={styles.tip} data-tip='Text style'>
            <select
              className={styles.style}
              aria-label='Text style'
              value={state?.style ?? "p"}
              disabled={disabled || !editor}
              onChange={(e) =>
                setStyle(e.target.value as (typeof STYLES)[number]["value"])
              }
            >
              {STYLES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </span>
          <span className={styles.gap} aria-hidden='true' />
          {tool(
            "Bold",
            state?.bold,
            () => editor?.chain().focus().toggleBold().run(),
            <strong>B</strong>,
          )}
          {tool(
            "Italic",
            state?.italic,
            () => editor?.chain().focus().toggleItalic().run(),
            <em>I</em>,
          )}
          <span className={styles.gap} aria-hidden='true' />
          {tool(
            "Bullet list",
            state?.bullets,
            () => editor?.chain().focus().toggleBulletList().run(),
            <svg viewBox='0 0 20 20' aria-hidden='true'>
              <circle cx='3.5' cy='5' r='1.5' />
              <circle cx='3.5' cy='10' r='1.5' />
              <circle cx='3.5' cy='15' r='1.5' />
              <path d='M8 5h10M8 10h10M8 15h10' />
            </svg>,
          )}
          {tool(
            "Numbered list",
            state?.numbers,
            () => editor?.chain().focus().toggleOrderedList().run(),
            <svg viewBox='0 0 20 20' aria-hidden='true'>
              <text x='1' y='7.2'>
                1
              </text>
              <text x='1' y='12.6'>
                2
              </text>
              <text x='1' y='18'>
                3
              </text>
              <path d='M8 5h10M8 10h10M8 15h10' />
            </svg>,
          )}
          <span className={styles.gap} aria-hidden='true' />
          {tool(
            state?.link ? "Change link" : "Add a link",
            state?.link,
            () => {
              setLinkError("");
              setLink(link === null ? (state?.href ?? "") : null);
            },
            <svg viewBox='0 0 20 20' aria-hidden='true'>
              <path d='M8.5 11.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1' />
              <path d='M11.5 8.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1' />
            </svg>,
          )}
          {tool(
            "Clear formatting",
            false,
            () => editor?.chain().focus().unsetAllMarks().clearNodes().run(),
            <svg viewBox='0 0 20 20' aria-hidden='true'>
              <path d='M5 4h11M10.5 4 8 16M4 17l12-12' />
            </svg>,
          )}
        </div>

        {link !== null && (
          <div className={styles.linkRow}>
            <input
              className={ui.input}
              type='url'
              inputMode='url'
              autoFocus
              aria-label='Web address for the link'
              placeholder='https://'
              value={link}
              onChange={(e) => {
                setLink(e.target.value);
                setLinkError("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  saveLink();
                }
                if (e.key === "Escape") setLink(null);
              }}
            />
            <button
              type='button'
              className={`${ui.btn} ${ui.small}`}
              onClick={saveLink}
            >
              {link.trim() ? "Save link" : "Remove link"}
            </button>
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
              onClick={() => setLink(null)}
            >
              Cancel
            </button>
            {linkError && (
              <p className={styles.linkError} role='alert'>
                {linkError}
              </p>
            )}
          </div>
        )}

        <EditorContent editor={editor} className={styles.content} />
      </div>
      <br />
      {hint && <span className={ui.hint}>{hint}</span>}
      <br />
      {length > MAX_RICH_CHARS * 0.9 && (
        <span className={ui.hint}>
          {length.toLocaleString()} of {MAX_RICH_CHARS.toLocaleString()}{" "}
          characters. Anything past that isn&apos;t saved.
        </span>
      )}
      {claims.length > 0 && <ClaimNote words={claims} />}
    </div>
  );
}

/** Shown under a box whose text has a word the site leaves out. It's a
 *  reminder, not a block: she can still save. */
export function ClaimNote({ words }: { words: string[] }) {
  return (
    <p className={styles.claims} role='status'>
      <strong>Check the wording.</strong> This has{" "}
      {words.map((w, i) => (
        <span key={w}>
          {i > 0 && (i === words.length - 1 ? " and " : ", ")}“{w}”
        </span>
      ))}{" "}
      in it. Your site doesn&apos;t say cure, treat, heal or diagnose, so please
      reword it. Words like support, ease, release and balance are fine.
    </p>
  );
}
