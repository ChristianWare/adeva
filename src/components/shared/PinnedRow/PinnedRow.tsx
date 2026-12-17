"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./PinnedRow.module.css";

/** How many pixels of page scroll move the cards one pixel sideways. */
const PACE = 1.25;
/** How quickly the cards catch up with the scroll each frame (0 to 1).
 *  Lower is softer; higher follows the finger more tightly. */
const EASE = 0.22;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** On phones, holds a section's header and card row in place, centred on
 *  the screen, while scrolling down slides the cards sideways. Once the
 *  last card is in view the page carries on scrolling down. The row moves
 *  with a GPU transform, eased a touch each frame, so it glides rather
 *  than stepping. Larger screens, and people who ask for less motion, get
 *  the normal layout.
 *
 *  The row is the element inside marked data-track. The section around it
 *  should have `overflow-x: clip` on phones, so the cards are trimmed at
 *  the screen edges as they slide. */
export default function PinnedRow({ children }: { children: ReactNode }) {
  const outer = useRef<HTMLDivElement>(null);
  const stick = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const o = outer.current;
    const s = stick.current;
    const track = s?.querySelector<HTMLElement>("[data-track]");
    if (!o || !s || !track) return;

    const phone = window.matchMedia("(max-width: 568px)");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let on = false;
    let slide = 0; // how far the row can move, in px
    let travel = 0; // how much page scroll that takes
    let top = 0;
    let target = 0;
    let current = 0;
    let frame = 0;

    const paint = (x: number) => {
      track.style.transform = `translate3d(${-x}px, 0, 0)`;
    };

    const aim = () => {
      const p = clamp((top - o.getBoundingClientRect().top) / travel);
      target = p * slide;
    };

    // Runs every frame while the row is catching up, then stops.
    const tick = () => {
      frame = 0;
      if (!on) return;
      aim();
      current += (target - current) * EASE;
      if (Math.abs(target - current) < 0.3) current = target;
      paint(current);
      if (current !== target) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (on && !frame) frame = requestAnimationFrame(tick);
    };

    const measure = () => {
      on = phone.matches && !calm.matches;
      o.classList.toggle(styles.pinned, on);
      track.style.transform = "";
      if (!on) {
        o.style.height = "";
        s.style.top = "";
        return;
      }
      // How far the row can slide: from where it sits now to where the
      // last card's right edge lines up with the row's right padding.
      const last = track.lastElementChild as HTMLElement | null;
      if (!last) return;
      const pad = parseFloat(getComputedStyle(track).paddingRight) || 0;
      slide = Math.max(
        0,
        last.getBoundingClientRect().right +
          pad -
          track.getBoundingClientRect().right,
      );
      travel = slide * PACE;
      // Held in the middle of the screen (or at the top if it's taller).
      top = Math.max(0, (window.innerHeight - s.offsetHeight) / 2);
      s.style.top = `${top}px`;
      o.style.height = `${s.offsetHeight + travel}px`;
      aim();
      current = target;
      paint(current);
    };

    measure();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", measure);
    phone.addEventListener("change", measure);
    calm.addEventListener("change", measure);
    // Card photos and fonts can change the height after the first paint.
    const watcher = new ResizeObserver(measure);
    watcher.observe(s);
    return () => {
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", measure);
      phone.removeEventListener("change", measure);
      calm.removeEventListener("change", measure);
      watcher.disconnect();
      cancelAnimationFrame(frame);
      track.style.transform = "";
    };
  }, []);

  return (
    <div ref={outer} className={styles.pin}>
      <div ref={stick} className={styles.stick}>
        {children}
      </div>
    </div>
  );
}
