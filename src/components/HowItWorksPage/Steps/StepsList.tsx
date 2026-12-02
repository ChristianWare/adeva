"use client";

import { useEffect, useRef } from "react";
import styles from "./Steps.module.css";

/** The list of step cards. Sets --stick, where the cards stop: 4rem from
 *  the top, or, when a card is taller than the screen (phones), just high
 *  enough that the whole card shows before the next one covers it. */
export default function StepsList({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = ref.current;
    const first = list?.firstElementChild as HTMLElement | null;
    if (!list || !first) return;

    const update = () => {
      const rem = parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      const top = 4 * rem;
      const room = window.innerHeight - first.offsetHeight - 1.6 * rem;
      list.style.setProperty("--stick", `${Math.min(top, room)}px`);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(first);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <ol ref={ref} className={styles.list}>
      {children}
    </ol>
  );
}
