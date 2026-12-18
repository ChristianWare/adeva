"use client";

import { useEffect, useState } from "react";
import styles from "./Toasts.module.css";

/** The admin's notices after a change: a card that slides in from the
 *  right, bottom right of the screen, with a thin bar along the top that
 *  shrinks until it slides back out. Hovering pauses it; × closes it. */

export type ToastKind = "success" | "error" | "info";

export type ToastItem = {
  id: number;
  message: string;
  kind: ToastKind;
  /** How long it stays, in milliseconds. */
  ms: number;
};

/** How long a notice stays: errors a little longer, to be read. */
export const toastMs = (kind: ToastKind) => (kind === "error" ? 6500 : 4500);

/** The slide back out, then the gap closing, in milliseconds (keep in
 *  step with the CSS). */
const LEAVE_MS = 380;
const CLOSE_MS = 260;

export default function Toasts({
  items,
  onGone,
}: {
  items: ToastItem[];
  onGone: (id: number) => void;
}) {
  return (
    <div className={styles.stack} aria-live='polite'>
      {items.map((t) => (
        <Toast key={t.id} t={t} onGone={onGone} />
      ))}
    </div>
  );
}

function Toast({ t, onGone }: { t: ToastItem; onGone: (id: number) => void }) {
  // "enter" for one frame (off to the right), then "in"; "out" slides it
  // back, "close" closes the gap it leaves, then it's removed.
  const [state, setState] = useState<"enter" | "in" | "out" | "close">("enter");

  useEffect(() => {
    const frame = requestAnimationFrame(() =>
      requestAnimationFrame(() => setState("in")),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (state === "out") {
      const next = setTimeout(() => setState("close"), LEAVE_MS);
      return () => clearTimeout(next);
    }
    if (state === "close") {
      const done = setTimeout(() => onGone(t.id), CLOSE_MS);
      return () => clearTimeout(done);
    }
  }, [state, onGone, t.id]);

  // "Booking added · $175 charged · confirmation emailed": the first part
  // is the headline, the rest the details.
  const [title, ...rest] = t.message.split(" · ");
  const detail = rest.join(" · ");

  return (
    <div className={styles.slot} data-state={state}>
      <div
        className={styles.toast}
        data-kind={t.kind}
        role={t.kind === "error" ? "alert" : "status"}
      >
        <span
          className={styles.bar}
          style={{ animationDuration: `${t.ms}ms` }}
          onAnimationEnd={() => setState("out")}
          aria-hidden='true'
        />
        <span className={styles.inner}>
          <span className={styles.icon} aria-hidden='true'>
            {t.kind === "success" ? <Check /> : t.kind === "error" ? "!" : "i"}
          </span>
          <span className={styles.text}>
            <span className={styles.title}>{title}</span>
            {detail && <span className={styles.detail}>{detail}</span>}
          </span>
          <button
            type='button'
            className={styles.close}
            onClick={() => setState("out")}
            aria-label='Close'
          >
            <svg viewBox='0 0 16 16' aria-hidden='true'>
              <path d='M4 4l8 8M12 4l-8 8' />
            </svg>
          </button>
        </span>
      </div>
    </div>
  );
}

function Check() {
  return (
    <svg viewBox='0 0 16 16' aria-hidden='true'>
      <path d='M3.5 8.5l3 3 6-7' />
    </svg>
  );
}
