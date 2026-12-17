"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./WhatIsThis.module.css";

/** How many pixels of page scroll move the cards one pixel sideways. */
const PACE = 1.25;

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** On phones, holds the header and the card row in place, centred on the
 *  screen, while scrolling down slides the cards sideways. Once the last
 *  card is in view the page carries on scrolling down. Larger screens,
 *  and people who ask for less motion, get the normal layout. The row is
 *  the element inside marked data-track. */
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
    let travel = 0;
    let top = 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!on || travel <= 0) return;
      const p = clamp((top - o.getBoundingClientRect().top) / travel);
      track.scrollLeft = (p * travel) / PACE;
    };

    const measure = () => {
      on = phone.matches && !calm.matches;
      o.classList.toggle(styles.pinned, on);
      if (!on) {
        o.style.height = "";
        s.style.top = "";
        track.scrollLeft = 0;
        return;
      }
      // How far the row can slide: its full width less what fits.
      travel = Math.max(0, track.scrollWidth - track.clientWidth) * PACE;
      // Held in the middle of the screen (or at the top if it's taller).
      top = Math.max(0, (window.innerHeight - s.offsetHeight) / 2);
      s.style.top = `${top}px`;
      o.style.height = `${s.offsetHeight + travel}px`;
      update();
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    phone.addEventListener("change", measure);
    calm.addEventListener("change", measure);
    // Card photos and fonts can change the height after the first paint.
    const watcher = new ResizeObserver(measure);
    watcher.observe(s);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      phone.removeEventListener("change", measure);
      calm.removeEventListener("change", measure);
      watcher.disconnect();
      cancelAnimationFrame(frame);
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
