"use client";

import { Fragment, useEffect, useRef } from "react";
import styles from "./ScrollRevealText.module.css";

type Props = {
  text: string;
  /** The tag to render: a heading or a paragraph. */
  as?: "h2" | "h3" | "p";
  className?: string;
};

/** How faint a letter is before it fills in (0 to 1). */
const LIGHT = 0.18;
/** How many letters are part-way through filling in at once. */
const SOFT = 14;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Text whose letters start faint and fill in with the text's own colour,
 *  one after another, as the page scrolls. It begins when the top of the
 *  text is 85% of the way down the screen and is done when its last line
 *  reaches the middle. Screen readers get the plain sentence. People who
 *  ask for less motion see it fully filled in. */
export default function ScrollRevealText({
  text,
  as = "p",
  className = "",
}: Props) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chars = Array.from(el.querySelectorAll<HTMLElement>("[data-char]"));
    const n = chars.length;

    const fill = (p: number) => {
      const head = p * (n + SOFT);
      for (let i = 0; i < n; i++) {
        const t = clamp((head - i) / SOFT);
        chars[i].style.opacity = String(LIGHT + (1 - LIGHT) * t);
      }
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fill(1);
      return;
    }

    let frame = 0;
    let last = -1;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.85;
      const end = vh * 0.5;
      const p = clamp((start - rect.top) / (start - end + rect.height));
      if (Math.abs(p - last) < 0.001) return;
      last = p;
      fill(p);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [text]);

  const words = text.split(" ");

  // One element type for the ref; h2, h3 and p all behave the same here.
  const Tag = as as "h2";

  return (
    <Tag ref={ref} className={className}>
      <span className={styles.srOnly}>{text}</span>
      <span aria-hidden='true'>
        {words.map((word, w) => (
          <Fragment key={w}>
            <span className={styles.word}>
              {Array.from(word).map((c, i) => (
                <span key={i} data-char='' className={styles.char}>
                  {c}
                </span>
              ))}
            </span>
            {w < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </span>
    </Tag>
  );
}
