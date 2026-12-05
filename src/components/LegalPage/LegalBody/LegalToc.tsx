"use client";

import { useEffect, useState } from "react";
import styles from "./LegalBody.module.css";

export type TocItem = { id: string; label: string };

/** "On this page", like the service pages: jumps to a section when
 *  clicked, and marks the section in the middle of the screen. */
export default function LegalToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState(items[0]?.id);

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
    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

  return (
    <nav className={styles.toc} aria-label='On this page'>
      <p className={styles.tocLabel}>On this page</p>
      <ol className={styles.tocList}>
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              className={`${styles.tocLink} ${active === item.id ? styles.tocActive : ""}`}
              aria-current={active === item.id ? "true" : undefined}
            >
              {item.label}
              <span className={styles.tocDot} aria-hidden='true' />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
