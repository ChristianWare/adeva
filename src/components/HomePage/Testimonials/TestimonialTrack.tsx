"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Testimonial } from "@/lib/testimonials";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import styles from "./Testimonials.module.css";

/** Header (passed in), the arrows, and a row of cards that scrolls. */
export default function TestimonialTrack({
  items,
  children,
}: {
  items: Testimonial[];
  children: React.ReactNode;
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  const update = useCallback(() => {
    const t = trackRef.current;
    if (!t) return;
    setAtStart(t.scrollLeft <= 2);
    setAtEnd(t.scrollLeft + t.clientWidth >= t.scrollWidth - 2);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update]);

  const go = (dir: 1 | -1) => {
    const t = trackRef.current;
    const card = t?.querySelector("li");
    if (!t || !card) return;
    const gap = parseFloat(getComputedStyle(t).columnGap) || 0;
    t.scrollBy({ left: dir * (card.clientWidth + gap), behavior: "smooth" });
  };

  const arrows = (
    <div className={styles.arrows}>
      <button
        type='button'
        className={styles.arrowBtn}
        onClick={() => go(-1)}
        disabled={atStart}
        aria-label='Previous'
      >
        <Arrow className={`${styles.arrowIcon} ${styles.arrowLeft}`} />
      </button>
      <button
        type='button'
        className={styles.arrowBtn}
        onClick={() => go(1)}
        disabled={atEnd}
        aria-label='Next'
      >
        <Arrow className={`${styles.arrowIcon} ${styles.arrowRight}`} />
      </button>
    </div>
  );

  return (
    <>
      <div className={styles.head}>
        <div className={styles.headText}>{children}</div>
        {arrows}
      </div>

      <ul
        ref={trackRef}
        className={styles.track}
        onScroll={update}
        aria-label='Testimonials'
      >
        {items.map((t) => (
          <li key={t.name} className={styles.card}>
            <span className={styles.quoteMark} aria-hidden='true'>
              &ldquo;
            </span>
            <blockquote className={styles.quote}>{t.quote}</blockquote>
            <div className={styles.person}>
              <span className={styles.avatar} aria-hidden='true'>
                {t.initials ?? <Lotus className={styles.avatarLotus} />}
              </span>
              <span>
                <span className={styles.name}>{t.name}</span>
                <span className={styles.detail}>{t.detail}</span>
              </span>
            </div>
          </li>
        ))}
      </ul>

      <div className={styles.arrowsBelow}>{arrows}</div>
    </>
  );
}
