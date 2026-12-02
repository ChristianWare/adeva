"use client";

import { useEffect, useRef } from "react";
import styles from "./Stories.module.css";

/** Sets --p from 0 to 1 as the grid scrolls up into view, so the side
 *  cards slide out from behind the photo (desktop only, in the CSS). */
export default function StoriesGrid({
  children,
}: {
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when the grid's top reaches the bottom of the screen, 1 when its
      // middle reaches three quarters of the way down.
      const start = vh;
      const end = vh * 0.75 - r.height / 2;
      const p = Math.min(1, Math.max(0, (start - r.top) / (start - end)));
      el.style.setProperty("--p", p.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={ref} className={styles.grid}>
      {children}
    </div>
  );
}
