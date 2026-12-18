"use client";

import type { ReactNode } from "react";
import ui from "../ui.module.css";
import styles from "./Trash.module.css";

/** Above a list with ticked rows: how many, what can be done to them, and
 *  Clear. */
export default function SelectBar({
  count,
  noun,
  onClear,
  children,
}: {
  count: number;
  noun: [one: string, many: string];
  onClear: () => void;
  children: ReactNode;
}) {
  if (count === 0) return null;
  return (
    <div className={styles.selectBar} role='region' aria-label='Selected'>
      <span className={styles.selectCount}>
        {count} {count === 1 ? noun[0] : noun[1]} selected
      </span>
      <div className={ui.btnRow}>
        {children}
        <button
          type='button'
          className={`${ui.btn} ${ui.small} ${styles.onDarkGhost}`}
          onClick={onClear}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
