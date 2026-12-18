"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./ConfirmDialog.module.css";

/** "Are you sure?" for something that can't be undone, such as deleting a
 *  booking or an event. Keeping it is the safe choice, so that button has
 *  the focus, and Escape or a tap outside the card keeps it too. While
 *  `busy`, nothing closes the card. */
export default function ConfirmDialog({
  title,
  children,
  confirm,
  cancel = "Keep it",
  busy = false,
  busyText = "Deleting…",
  error,
  safe = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  children: ReactNode;
  confirm: string;
  cancel?: string;
  busy?: boolean;
  busyText?: string;
  /** Why it didn't work, shown in the card. */
  error?: string;
  /** Nothing is lost (restoring, say): a green button, not a red one. */
  safe?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const titleId = useId();
  const textId = useId();
  const keepRef = useRef<HTMLButtonElement>(null);
  const goRef = useRef<HTMLButtonElement>(null);
  // The latest of these, for the key handler set up once below.
  const busyRef = useRef(busy);
  const cancelRef = useRef(onCancel);
  useEffect(() => {
    busyRef.current = busy;
    cancelRef.current = onCancel;
  }, [busy, onCancel]);

  // The page behind doesn't scroll while the card is open, and focus goes
  // back where it was afterwards.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    keepRef.current?.focus({ preventScroll: true });
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (!busyRef.current) cancelRef.current();
      }
      // Tab moves between the two buttons only.
      if (e.key === "Tab") {
        e.preventDefault();
        const next =
          document.activeElement === keepRef.current
            ? goRef.current
            : keepRef.current;
        next?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className={styles.wrap}>
      <div
        className={styles.scrim}
        onClick={() => !busy && onCancel()}
        aria-hidden='true'
      />
      <div
        className={styles.card}
        role='alertdialog'
        aria-modal='true'
        aria-labelledby={titleId}
        aria-describedby={textId}
      >
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <div id={textId} className={styles.text}>
          {children}
        </div>
        {error && (
          <p className={styles.error} role='alert'>
            {error}
          </p>
        )}
        <div className={styles.btns}>
          <button
            ref={keepRef}
            type='button'
            className={`${styles.btn} ${styles.keep}`}
            disabled={busy}
            onClick={onCancel}
          >
            {cancel}
          </button>
          <button
            ref={goRef}
            type='button'
            className={`${styles.btn} ${safe ? styles.goSafe : styles.go}`}
            disabled={busy}
            onClick={onConfirm}
          >
            {busy ? busyText : confirm}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
