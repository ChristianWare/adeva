"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import { dayKey, todayAZ } from "@/lib/bookingTimes";
// The booking page's calendar styles, so the two calendars always match.
import cal from "@/components/BookPage/BookCalendar/BookCalendar.module.css";
import { IconCalendar } from "../icons";
import ui from "../ui.module.css";
import styles from "./DateField.module.css";

/** A date field for the admin, with the booking page's calendar in place
 *  of the browser's own picker. The value is "YYYY-MM-DD", or "" for
 *  none. */

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const noon = (day: string) => new Date(`${day}T12:00:00-07:00`);

/** "Sun, Jan 10, 2027" */
function shown(day: string) {
  return noon(day).toLocaleDateString("en-US", {
    timeZone: "America/Phoenix",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** The day `n` days after `day`. */
function shift(day: string, n: number) {
  const d = noon(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

type Month = { y: number; m: number };
const monthOf = (day: string): Month => {
  const [y, m] = day.split("-").map(Number);
  return { y, m: m - 1 };
};
const index = (v: Month) => v.y * 12 + v.m;
const fromIndex = (i: number): Month => ({ y: Math.floor(i / 12), m: i % 12 });

export default function DateField({
  label,
  hint,
  value,
  onChange,
  min,
  optional,
  placeholder = "Pick a date",
  wide,
  invalid,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (day: string) => void;
  /** The first day that can be picked, "YYYY-MM-DD". */
  min?: string;
  /** Shows a Clear button. */
  optional?: boolean;
  placeholder?: string;
  /** Marks the field red: it needs filling in. */
  invalid?: boolean;
  wide?: boolean;
}) {
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [today] = useState(() => todayAZ());
  const [view, setView] = useState<Month>(() => monthOf(value || min || today));
  // The day keyboard focus sits on inside the calendar.
  const [focusDay, setFocusDay] = useState<string | null>(null);

  const canPick = (day: string) => !min || day >= min;

  const show = () => {
    const start = value || (min && min > today ? min : today);
    setView(monthOf(start));
    setFocusDay(start);
    setOpen(true);
  };

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) trigger.current?.focus();
  };

  const pick = (day: string) => {
    onChange(day);
    close();
  };

  // Close on a click outside.
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  // Keep keyboard focus on the focused day as it moves.
  useEffect(() => {
    if (!open || !focusDay) return;
    grid.current
      ?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)
      ?.focus();
  }, [open, focusDay, view]);

  // Back as far as the first day allowed (or ten years), and always far
  // enough to show the day already chosen.
  const floor = min ? monthOf(min) : fromIndex(index(monthOf(today)) - 120);
  const earliest = Math.min(
    index(floor),
    value ? index(monthOf(value)) : Infinity,
  );
  const canPrev = index(view) > earliest;
  const move = (d: number) => setView((v) => fromIndex(index(v) + d));

  const startDay = new Date(Date.UTC(view.y, view.m, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: startDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) =>
      dayKey(view.y, view.m, i + 1),
    ),
  ];
  const title = new Date(Date.UTC(view.y, view.m, 15)).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric", timeZone: "UTC" },
  );

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (!focusDay) return;
    const steps: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    const n = steps[e.key];
    if (!n) return;
    e.preventDefault();
    const next = shift(focusDay, n);
    if (!canPick(next)) return;
    setFocusDay(next);
    if (index(monthOf(next)) !== index(view)) setView(monthOf(next));
  };

  return (
    <div
      ref={wrap}
      className={`${ui.field} ${styles.wrap} ${wide ? ui.wide : ""}`}
    >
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
          className={value ? undefined : styles.placeholder}
        >
          {value ? shown(value) : placeholder}
        </span>
        <IconCalendar />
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
            <div className={cal.head}>
              <p className={`${cal.month} ${styles.month}`} aria-live='polite'>
                {title}
              </p>
              <div className={cal.arrows}>
                <button
                  type='button'
                  className={cal.arrowBtn}
                  onClick={() => move(-1)}
                  disabled={!canPrev}
                  aria-label='Previous month'
                >
                  <Arrow className={`${cal.arrow} ${cal.prev}`} />
                </button>
                <button
                  type='button'
                  className={cal.arrowBtn}
                  onClick={() => move(1)}
                  aria-label='Next month'
                >
                  <Arrow className={cal.arrow} />
                </button>
              </div>
            </div>

            <div ref={grid} className={cal.grid} role='grid' aria-label={title}>
              {WEEKDAYS.map((w) => (
                <span key={w} className={cal.weekday} role='columnheader'>
                  {w}
                </span>
              ))}
              {cells.map((c, i) => {
                if (!c) return <span key={`e${i}`} aria-hidden='true' />;
                const ok = canPick(c);
                const selected = c === value;
                return (
                  <button
                    key={c}
                    type='button'
                    role='gridcell'
                    data-day={c}
                    tabIndex={c === focusDay ? 0 : -1}
                    className={[
                      cal.day,
                      styles.day,
                      ok ? cal.open : "",
                      selected ? cal.selected : "",
                      c === today ? cal.today : "",
                    ].join(" ")}
                    disabled={!ok}
                    aria-selected={selected}
                    aria-label={shown(c)}
                    onClick={() => pick(c)}
                    onFocus={() => setFocusDay(c)}
                  >
                    {Number(c.slice(8))}
                  </button>
                );
              })}
            </div>

            <div className={styles.foot}>
              {canPick(today) && (
                <button
                  type='button'
                  className={styles.link}
                  onClick={() => pick(today)}
                >
                  Today
                </button>
              )}
              {optional && value && (
                <button
                  type='button'
                  className={styles.link}
                  onClick={() => pick("")}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
