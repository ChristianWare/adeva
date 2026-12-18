import { TZ_OFFSET } from "@/lib/bookingConfig";
import {
  blocksOn,
  DEFAULT_HOURS,
  isOffDay,
  SLOT_STEP,
  timesOn,
  type OffSpan,
  type StudioHours,
} from "@/lib/hours";

/** Dates are "YYYY-MM-DD" strings in Arizona time. */

export function todayAZ(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Phoenix",
  }).format(now);
}

/** A day's date at noon in Arizona, safe for reading the weekday. */
const noon = (day: string) => new Date(`${day}T12:00:00${TZ_OFFSET}`);

export const weekday = (day: string) => noon(day).getUTCDay();

export const pad = (n: number) => String(n).padStart(2, "0");

export const dayKey = (y: number, m: number, d: number) =>
  `${y}-${pad(m + 1)}-${pad(d)}`;

export function formatDay(day: string, long = false) {
  return noon(day).toLocaleDateString("en-US", {
    timeZone: "America/Phoenix",
    weekday: long ? "long" : "short",
    month: long ? "long" : "short",
    day: "numeric",
  });
}

/** formatDay with the year, for emails: "Wednesday, December 30, 2026"
 *  (long) or "Wed, Dec 30, 2026". */
export function formatDate(day: string, long = false) {
  return noon(day).toLocaleDateString("en-US", {
    timeZone: "America/Phoenix",
    weekday: long ? "long" : "short",
    month: long ? "long" : "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTime(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${pad(m)} ${h < 12 ? "am" : "pm"}`;
}

export type Slot = { minutes: number; open: boolean };

/** Minutes kept free before and after each booked session, unless
 *  Dionna sets another gap on the Hours page. */
export const BUFFER = DEFAULT_HOURS.gap;

/** Time already taken on a day, in minutes after midnight, buffer
 *  included. Comes from the saved bookings. */
export type Busy = { day: string; start: number; end: number };

/** The taken stretch for a booking at `start` lasting `length` minutes,
 *  with the gap kept around it. */
export const busyFor = (
  day: string,
  start: number,
  length: number,
  gap = BUFFER,
): Busy => ({
  day,
  start: start - gap,
  end: start + length + gap,
});

const overlaps = (t: number, length: number, b: Busy) =>
  t < b.end && t + length > b.start;

/** The moment a start time begins, in milliseconds. */
export const startsAt = (day: string, minutes: number) =>
  Date.parse(
    `${day}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00${TZ_OFFSET}`,
  );

/** The last day that can be booked: the end of the month the calendar
 *  lets you reach, `monthsAhead` months after this one. */
export function lastDay(now: number, monthsAhead = DEFAULT_HOURS.monthsAhead) {
  const [y, m] = todayAZ(new Date(now)).split("-").map(Number);
  const i = y * 12 + (m - 1) + monthsAhead;
  const year = Math.floor(i / 12);
  const month = i % 12;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return dayKey(year, month, days);
}

/** Start times for a session of `length` minutes on `day`, with that
 *  day's hours. Closed days and whole days off have none; times inside the
 *  notice window are left out; times that run into a booked session or
 *  part-day time off (with the gap around it) are shown as taken. */
export function slotsFor(
  day: string,
  length: number,
  now = Date.now(),
  busy: Busy[] = [],
  hours: StudioHours = DEFAULT_HOURS,
  off: OffSpan[] = [],
) {
  const times = timesOn(hours, weekday(day));
  if (!times || isOffDay(day, off)) return [];
  const earliest = now + hours.noticeHours * 3_600_000;
  const taken = [
    ...busy.filter((b) => b.day === day),
    ...blocksOn(day, off).map((t) => ({
      day,
      start: t.start - hours.gap,
      end: t.end + hours.gap,
    })),
  ];
  const slots: Slot[] = [];
  for (let t = times.open; t + length <= times.close; t += SLOT_STEP) {
    if (startsAt(day, t) < earliest) continue;
    slots.push({ minutes: t, open: !taken.some((b) => overlaps(t, length, b)) });
  }
  return slots;
}

export const hasOpenSlot = (
  day: string,
  length: number,
  now?: number,
  busy?: Busy[],
  hours?: StudioHours,
  off?: OffSpan[],
) => slotsFor(day, length, now, busy, hours, off).some((s) => s.open);

/** True when `minutes` on `day` is a start time the booking page offers
 *  (that day's hours and not time off, on the half hour, with enough
 *  notice and not too far ahead), ignoring what's already booked. The
 *  server checks this before taking a booking. */
export function isOfferedTime(
  day: string,
  minutes: number,
  length: number,
  now = Date.now(),
  hours: StudioHours = DEFAULT_HOURS,
  off: OffSpan[] = [],
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(minutes)) {
    return false;
  }
  if (day > lastDay(now, hours.monthsAhead)) return false;
  // With nothing booked, only part-day time off makes a time taken.
  return slotsFor(day, length, now, [], hours, off).some(
    (s) => s.minutes === minutes && s.open,
  );
}
