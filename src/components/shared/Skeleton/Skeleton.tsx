import type { CSSProperties } from "react";
import styles from "./Skeleton.module.css";

/** The grey shapes a page shows while its real content loads: one block
 *  where each heading, line of text, photo and button will be, in the
 *  same place and at the same size, so nothing jumps when the content
 *  arrives. A soft sheen moves across them (not for people who've asked
 *  for less motion). */

/** One shape. Sizes are any CSS length; "em" follows the text size of
 *  whatever it sits in, so a bone inside a heading is a heading's height. */
export function Bone({
  w = "100%",
  h = "1em",
  r,
  light,
  className = "",
  style,
}: {
  w?: string;
  h?: string;
  /** Corner radius. Defaults to a soft 0.6em. */
  r?: string;
  /** On a dark panel (the green cards and heroes). */
  light?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={`${styles.bone} ${light ? styles.light : ""} ${className}`}
      style={{ width: w, height: h, borderRadius: r, ...style }}
      aria-hidden='true'
    />
  );
}

/** Lines of text: each a line tall, the last one shorter. */
export function Lines({
  n = 3,
  last = "62%",
  light,
  className = "",
}: {
  n?: number;
  last?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <span className={`${styles.lines} ${className}`} aria-hidden='true'>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={styles.line}>
          <Bone w={i === n - 1 ? last : "100%"} h='0.72em' light={light} />
        </span>
      ))}
    </span>
  );
}

/** Tells a screen reader the page is loading. The shapes themselves are
 *  hidden from it. */
export function LoadingNote({ what = "Loading" }: { what?: string }) {
  return (
    <span className={styles.note} role='status' aria-live='polite'>
      {what}
    </span>
  );
}
