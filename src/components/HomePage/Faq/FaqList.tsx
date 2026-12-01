"use client";

import { useId, useState } from "react";
import styles from "./Faq.module.css";

type Item = { q: string; a: string };

/** One question open at a time; the first starts open. */
export default function FaqList({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();

  return (
    <ul className={styles.list}>
      {items.map((item, i) => {
        const isOpen = open === i;
        const id = `${base}-${i}`;
        return (
          <li
            key={item.q}
            className={`${styles.item} ${isOpen ? styles.open : ""}`}
          >
            <h3 className={styles.qWrap}>
              <button
                type='button'
                className={styles.question}
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                {item.q}
                <span className={styles.toggle} aria-hidden='true'>
                  <span className={styles.plus} />
                </span>
              </button>
            </h3>
            <div id={id} className={styles.answerWrap} inert={!isOpen}>
              <p className={styles.answer}>{item.a}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
