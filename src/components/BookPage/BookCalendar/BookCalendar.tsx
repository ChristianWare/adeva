"use client";

import { useState } from "react";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import {
  type Busy,
  dayKey,
  formatDay,
  formatTime,
  hasOpenSlot,
  slotsFor,
  todayAZ,
} from "@/lib/bookingTimes";
import { daysText, type StudioHours } from "@/lib/hours";
import styles from "./BookCalendar.module.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

type Props = {
  length: number;
  day: string | null;
  time: number | null;
  onDay: (day: string) => void;
  onTime: (minutes: number) => void;
  /** Times already booked, so they show as taken. */
  busy?: Busy[];
  /** Days Dionna is away: no times. */
  off?: { from: string; to: string }[];
  /** Her hours (Hours & time off in the admin). */
  hours: StudioHours;
};

/** A month calendar showing only days with open times, then the open
 *  times for the chosen day. */
export default function BookCalendar({
  length,
  day,
  time,
  onDay,
  onTime,
  busy = [],
  off = [],
  hours,
}: Props) {
  const today = todayAZ();
  const [ty, tm] = today.split("-").map(Number);
  const first = { y: ty, m: tm - 1 };
  const [view, setView] = useState(() => {
    if (day) {
      const [y, m] = day.split("-").map(Number);
      return { y, m: m - 1 };
    }
    return first;
  });

  const monthIndex = (v: { y: number; m: number }) => v.y * 12 + v.m;
  const offset = monthIndex(view) - monthIndex(first);
  const canPrev = offset > 0;
  const canNext = offset < hours.monthsAhead;
  const move = (d: number) =>
    setView((v) => {
      const i = monthIndex(v) + d;
      return { y: Math.floor(i / 12), m: i % 12 };
    });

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

  const slots = day ? slotsFor(day, length, undefined, busy, hours, off) : [];

  return (
    <div className={styles.wrap}>
      <div className={styles.calendar}>
        <div className={styles.head}>
          <p className={styles.month} aria-live='polite'>
            {title}
          </p>
          <div className={styles.arrows}>
            <button
              type='button'
              className={styles.arrowBtn}
              onClick={() => move(-1)}
              disabled={!canPrev}
              aria-label='Previous month'
            >
              <Arrow className={`${styles.arrow} ${styles.prev}`} />
            </button>
            <button
              type='button'
              className={styles.arrowBtn}
              onClick={() => move(1)}
              disabled={!canNext}
              aria-label='Next month'
            >
              <Arrow className={styles.arrow} />
            </button>
          </div>
        </div>

        <div className={styles.grid} role='grid' aria-label={title}>
          {WEEKDAYS.map((w) => (
            <span key={w} className={styles.weekday} role='columnheader'>
              {w}
            </span>
          ))}
          {cells.map((c, i) => {
            if (!c) return <span key={`e${i}`} aria-hidden='true' />;
            const past = c < today;
            const open =
              !past && hasOpenSlot(c, length, undefined, busy, hours, off);
            const selected = c === day;
            return (
              <button
                key={c}
                type='button'
                role='gridcell'
                className={[
                  styles.day,
                  open ? styles.open : "",
                  selected ? styles.selected : "",
                  c === today ? styles.today : "",
                ].join(" ")}
                disabled={!open}
                aria-selected={selected}
                aria-label={`${formatDay(c, true)}${open ? "" : ", unavailable"}`}
                onClick={() => onDay(c)}
              >
                {Number(c.slice(8))}
              </button>
            );
          })}
        </div>

        <p className={styles.legend}>
          <span className={styles.legendDot} aria-hidden='true' />
          Open days · {daysText(hours.days)}, Arizona time
        </p>
      </div>

      <div className={styles.times}>
        {day ? (
          <>
            <p className={styles.timesTitle}>{formatDay(day, true)}</p>
            <p className={styles.timesSub}>
              Start times for a {length}-minute session
            </p>
            <div className={styles.slots}>
              {slots.map((s) => (
                <button
                  key={s.minutes}
                  type='button'
                  className={`${styles.slot} ${time === s.minutes ? styles.slotOn : ""}`}
                  disabled={!s.open}
                  aria-pressed={time === s.minutes}
                  onClick={() => onTime(s.minutes)}
                >
                  {formatTime(s.minutes)}
                  {!s.open && <span className={styles.srOnly}> (booked)</span>}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className={styles.empty}>
            <p className={styles.timesTitle}>Pick a day</p>
            <p className={styles.timesSub}>
              Open days are marked on the calendar. Sessions are booked at least{" "}
              {hours.noticeHours} hours ahead.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
