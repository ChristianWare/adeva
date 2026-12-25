import { Fragment, type ReactNode } from "react";
import type { RichBlock, RichDoc, RichInline } from "@/lib/richText";
import styles from "./RichText.module.css";

/** Formatted text from the admin's editor (lib/richText.ts), drawn as
 *  real elements: paragraphs, h2 to h6, bold, italic, lists and links.
 *  It only knows those, so nothing else saved in a doc can show. */

function inline(content: RichInline[] | undefined): ReactNode {
  return (content ?? []).map((n, i) => {
    if (n.type === "hardBreak") return <br key={i} />;
    let node: ReactNode = n.text;
    for (const m of n.marks ?? []) {
      if (m.type === "bold") node = <strong>{node}</strong>;
      else if (m.type === "italic") node = <em>{node}</em>;
      else if (m.type === "link") {
        const outside = /^https?:/i.test(m.attrs.href);
        node = (
          <a
            href={m.attrs.href}
            target={outside ? "_blank" : undefined}
            rel={outside ? "noopener noreferrer" : undefined}
          >
            {node}
          </a>
        );
      }
    }
    return <Fragment key={i}>{node}</Fragment>;
  });
}

function block(b: RichBlock, key: number): ReactNode {
  if (b.type === "paragraph") {
    return b.content ? <p key={key}>{inline(b.content)}</p> : null;
  }
  if (b.type === "heading") {
    const Tag = `h${b.attrs.level}` as "h2" | "h3" | "h4" | "h5" | "h6";
    return <Tag key={key}>{inline(b.content)}</Tag>;
  }
  const Tag = b.type === "orderedList" ? "ol" : "ul";
  return (
    <Tag key={key}>
      {b.content.map((item, i) => (
        <li key={i}>{item.content.map(block)}</li>
      ))}
    </Tag>
  );
}

export default function RichText({
  doc,
  className = "",
}: {
  doc: RichDoc;
  className?: string;
}) {
  return (
    <div className={`${styles.rich} ${className}`}>
      {doc.content.map(block)}
    </div>
  );
}
