"use client";

import { useEffect, useState } from "react";
import { GROUPS, SERVICES } from "./services";
import styles from "./ServicesList.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

/** The list on the left, in two groups: follows the service in the middle
 *  of the screen, and jumps to a service when clicked. */
export default function ServicesNav() {
  const [active, setActive] = useState(SERVICES[0].id);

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
    for (const s of SERVICES) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav className={styles.toc} aria-label='Services'>
      {GROUPS.map((g) => (
        <div key={g.key} className={styles.tocGroup}>
          <p className={styles.tocLabel}>{g.label}</p>
          <ol className={styles.tocList}>
            {SERVICES.map((s, i) =>
              s.group === g.key ? (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={`${styles.tocLink} ${active === s.id ? styles.tocActive : ""}`}
                    aria-current={active === s.id ? "true" : undefined}
                  >
                    <span>
                      {pad(i + 1)} - {s.short}
                    </span>
                    <span className={styles.tocDot} aria-hidden='true' />
                  </a>
                </li>
              ) : null,
            )}
          </ol>
        </div>
      ))}
    </nav>
  );
}
