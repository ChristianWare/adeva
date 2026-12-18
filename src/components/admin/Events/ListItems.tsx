"use client";

import { useRef } from "react";
import { IconPlus, IconX } from "../icons";
import ui from "../ui.module.css";
import styles from "./Events.module.css";

/** A short list, one box per item (saved one per line): "What you'll
 *  experience". Enter adds the next item; × takes one away. */
export default function ListItems({
  label,
  hint,
  value,
  onChange,
  placeholder,
  max = 8,
  disabled,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  max?: number;
  disabled?: boolean;
}) {
  const items = value.split("\n");
  const list = items.length ? items : [""];
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  const set = (next: string[]) => onChange(next.join("\n"));
  const focus = (i: number) =>
    window.requestAnimationFrame(() => boxes.current[i]?.focus());

  const add = (at = list.length) => {
    if (list.length >= max) return;
    set([...list.slice(0, at), "", ...list.slice(at)]);
    focus(at);
  };
  const remove = (i: number) => {
    const next = list.filter((_, n) => n !== i);
    set(next.length ? next : [""]);
    focus(Math.max(0, i - 1));
  };

  return (
    <div className={`${ui.field} ${ui.wide}`}>
      <span className={ui.label}>{label}</span>
      <ol className={styles.listItems}>
        {list.map((item, i) => (
          <li key={i} className={styles.listItem}>
            <span className={styles.listDot} aria-hidden='true' />
            <input
              ref={(el) => {
                boxes.current[i] = el;
              }}
              className={ui.input}
              value={item}
              maxLength={160}
              placeholder={i === 0 ? placeholder : undefined}
              aria-label={`${label}: item ${i + 1}`}
              disabled={disabled}
              onChange={(e) =>
                set(list.map((x, n) => (n === i ? e.target.value : x)))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add(i + 1);
                }
                if (e.key === "Backspace" && !item && list.length > 1) {
                  e.preventDefault();
                  remove(i);
                }
              }}
            />
            <button
              type='button'
              className={styles.listRemove}
              aria-label={`Remove item ${i + 1}`}
              disabled={disabled || (list.length === 1 && !item)}
              onClick={() => remove(i)}
            >
              <IconX />
            </button>
          </li>
        ))}
      </ol>
      {list.length < max && !disabled && (
        <button
          type='button'
          className={`${ui.btn} ${ui.ghost} ${ui.small} ${styles.listAdd}`}
          onClick={() => add()}
        >
          <IconPlus /> Add another
        </button>
      )}
      {hint && <span className={ui.hint}>{hint}</span>}
    </div>
  );
}
