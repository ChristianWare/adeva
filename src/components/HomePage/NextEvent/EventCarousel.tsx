"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./NextEvent.module.css";

/** On phones (568px and below) the event cards become a carousel: the
 *  current card in the middle, the ones either side smaller and faded at
 *  the edges, swiped with a thumb or moved with the arrows, with a dot for
 *  each event. Larger screens keep the grid as it is. The row is the
 *  element inside marked data-track; each card is a [data-slide]. */
export default function EventCarousel({
  count,
  children,
}: {
  count: number;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const trackOf = () => root.current?.querySelector<HTMLElement>("[data-track]");
  const slidesOf = (track: HTMLElement) =>
    Array.from(track.querySelectorAll<HTMLElement>("[data-slide]"));

  useEffect(() => {
    const track = trackOf();
    if (!track) return;
    const slides = slidesOf(track);
    const phone = window.matchMedia("(max-width: 568px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!phone.matches) {
        slides.forEach((s) => {
          s.style.transform = "";
          s.style.opacity = "";
        });
        return;
      }
      const mid = track.scrollLeft + track.clientWidth / 2;
      let nearest = 0;
      let best = Infinity;
      slides.forEach((s, i) => {
        const centre = s.offsetLeft + s.offsetWidth / 2;
        const d = (centre - mid) / s.offsetWidth;
        if (Math.abs(d) < best) {
          best = Math.abs(d);
          nearest = i;
        }
        // The cards either side shrink and fade a little.
        const t = Math.min(1, Math.abs(d));
        s.style.transform = calm.matches ? "" : `scale(${1 - 0.12 * t})`;
        s.style.opacity = String(1 - 0.35 * t);
      });
      setActive(nearest);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    track.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    phone.addEventListener("change", onScroll);
    return () => {
      track.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      phone.removeEventListener("change", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const go = (i: number) => {
    const track = trackOf();
    if (!track) return;
    const slide = slidesOf(track)[i];
    if (!slide) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({
      left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
      behavior: calm ? "auto" : "smooth",
    });
  };

  return (
    <div ref={root} className={styles.carousel}>
      {children}
      {count > 1 && (
        <div className={styles.controls}>
          <button
            type='button'
            className={styles.navButton}
            onClick={() => go(active - 1)}
            disabled={active === 0}
            aria-label='Previous event'
          >
            <Chevron className={styles.chevron} />
          </button>
          <div className={styles.dots}>
            {Array.from({ length: count }, (_, i) => (
              <button
                key={i}
                type='button'
                className={`${styles.dot} ${i === active ? styles.dotActive : ""}`}
                onClick={() => go(i)}
                aria-label={`Event ${i + 1} of ${count}`}
                aria-current={i === active ? "true" : undefined}
              />
            ))}
          </div>
          <button
            type='button'
            className={styles.navButton}
            onClick={() => go(active + 1)}
            disabled={active === count - 1}
            aria-label='Next event'
          >
            <Chevron className={`${styles.chevron} ${styles.chevronNext}`} />
          </button>
        </div>
      )}
    </div>
  );
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
      className={className}
    >
      <path d='M15 5l-7 7 7 7' />
    </svg>
  );
}
