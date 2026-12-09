"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { formatTime, pad } from "@/lib/bookingTimes";
// The booking page's calendar and time styles, so the two always match.
import cal from "@/components/BookPage/BookCalendar/BookCalendar.module.css";
import { IconClock } from "../icons";
import ui from "../ui.module.css";
import styles from "../DateField/DateField.module.css";
import own from "./TimeField.module.css";

/** A time field for the admin, with the booking page's time buttons in
 *  place of the browser's own picker. The value is "HH:MM" (24-hour), or
 *  "" for none. */

/** Times offered: every 15 minutes from 6am to 10pm. */
const FIRST = 6 * 60;
const LAST = 22 * 60;
const STEP = 15;

const toMinutes = (v: string) => {
  const m = /^(\d{2}):(\d{2})$/.exec(v);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const toValue = (minutes: number) =>
  `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

const PARTS = [
  { name: "Morning", from: 0, to: 12 * 60 },
  { name: "Afternoon", from: 12 * 60, to: 17 * 60 },
  { name: "Evening", from: 17 * 60, to: 24 * 60 },
];

/** Columns in the grid, for the up and down arrow keys. */
const COLS = 3;

export default function TimeField({
  label,
  hint,
  value,
  onChange,
  after,
  placeholder = "Pick a time",
  invalid,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (time: string) => void;
  /** Only times after this one ("HH:MM") are offered, e.g. for an end time. */
  after?: string;
  placeholder?: string;
  /** Marks the field red: it needs filling in. */
  invalid?: boolean;
}) {
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [focusAt, setFocusAt] = useState<number | null>(null);

  const current = toMinutes(value);
  const floor = after ? toMinutes(after) : null;

  // Every quarter hour in range, plus the saved time if it's off the grid.
  const times: number[] = [];
  for (let t = FIRST; t <= LAST; t += STEP) {
    if (floor === null || t > floor) times.push(t);
  }
  if (current !== null && !times.includes(current)) {
    times.push(current);
    times.sort((a, b) => a - b);
  }

  const show = () => {
    const start =
      current ?? times.find((t) => t >= 9 * 60) ?? times[0] ?? null;
    setFocusAt(start);
    setOpen(true);
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  const pick = (t: number) => {
    onChange(toValue(t));
    close();
  };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  // Keep keyboard focus, and the list's scroll, on the focused time.
  useEffect(() => {
    if (!open || focusAt === null) return;
    const el = list.current?.querySelector<HTMLButtonElement>(
      `[data-time="${focusAt}"]`,
    );
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: "nearest" });
  }, [open, focusAt]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (focusAt === null) return;
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -COLS,
      ArrowDown: COLS,
    };
    const n = steps[e.key];
    if (!n) return;
    e.preventDefault();
    const i = times.indexOf(focusAt);
    const next = times[Math.min(times.length - 1, Math.max(0, i + n))];
    if (next !== undefined) setFocusAt(next);
  };

  return (
    <div ref={wrap} className={`${ui.field} ${styles.wrap}`}>
      <span className={ui.label} id={`${id}-label`}>
        {label}
      </span>
      <button
        ref={trigger}
        type='button'
        className={`${ui.input} ${styles.trigger} ${open ? styles.triggerOn : ""}`}
        aria-haspopup='dialog'
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => (open ? close(false) : show())}
      >
        <span
          id={`${id}-value`}
          className={current === null ? styles.placeholder : undefined}
        >
          {current === null ? placeholder : formatTime(current)}
        </span>
        <IconClock />
      </button>
      {hint && <span className={ui.hint}>{hint}</span>}

      {open && (
        <div
          className={styles.pop}
          role='dialog'
          aria-label={`Choose ${label.toLowerCase()}`}
          onKeyDown={onKey}
        >
          <div className={`${cal.calendar} ${styles.calendar}`}>
            <p className={`${cal.timesTitle} ${own.title}`}>{label}</p>
            <p className={cal.timesSub}>Arizona time</p>

            <div ref={list} className={own.list}>
              {PARTS.map((part) => {
                const here = times.filter(
                  (t) => t >= part.from && t < part.to,
                );
                if (!here.length) return null;
                return (
                  <div key={part.name} className={own.part}>
                    <p className={own.partName}>{part.name}</p>
                    <div className={`${cal.slots} ${own.slots}`}>
                      {here.map((t) => (
                        <button
                          key={t}
                          type='button'
                          data-time={t}
                          tabIndex={t === focusAt ? 0 : -1}
                          className={`${cal.slot} ${own.slot} ${t === current ? cal.slotOn : ""}`}
                          aria-pressed={t === current}
                          onClick={() => pick(t)}
                          onFocus={() => setFocusAt(t)}
                        >
                          {formatTime(t)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
              {times.length === 0 && (
                <p className={cal.timesSub}>No times left that day.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
