"use client";

import { useEffect, useState } from "react";
import { STEPS } from "./steps";
import styles from "./FirstVisit.module.css";

/** The list on the left: follows the step in the middle of the screen, and
 *  jumps to a step when clicked. */
export default function StepsNav() {
  const [active, setActive] = useState(STEPS[0].id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
        }
      },
      // A thin band across the middle of the screen.
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const s of STEPS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav className={styles.toc} aria-label='First visit steps'>
      <ol className={styles.tocList}>
        {STEPS.map((s, i) => (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              className={`${styles.tocLink} ${active === s.id ? styles.tocActive : ""}`}
              aria-current={active === s.id ? "step" : undefined}
            >
              <span>
                {String(i + 1).padStart(2, "0")} - {s.short}
              </span>
              <span className={styles.tocDot} aria-hidden='true' />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
