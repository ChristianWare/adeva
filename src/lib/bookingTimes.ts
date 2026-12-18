import { HOURS, TZ_OFFSET } from "@/lib/bookingConfig";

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

/** Minutes kept free before and after each booked session. */
export const BUFFER = 15;

/** Time already taken on a day, in minutes after midnight, buffer
 *  included. Comes from the saved bookings. */
export type Busy = { day: string; start: number; end: number };

/** The taken stretch for a booking at `start` lasting `length` minutes. */
export const busyFor = (day: string, start: number, length: number): Busy => ({
  day,
  start: start - BUFFER,
  end: start + length + BUFFER,
});

const overlaps = (t: number, length: number, b: Busy) =>
  t < b.end && t + length > b.start;

/** The moment a start time begins, in milliseconds. */
export const startsAt = (day: string, minutes: number) =>
  Date.parse(
    `${day}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00${TZ_OFFSET}`,
  );

/** The last day that can be booked: the end of the month the calendar
 *  lets you reach, HOURS.monthsAhead months after this one. */
function lastDay(now: number) {
  const [y, m] = todayAZ(new Date(now)).split("-").map(Number);
  const i = y * 12 + (m - 1) + HOURS.monthsAhead;
  const year = Math.floor(i / 12);
  const month = i % 12;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return dayKey(year, month, days);
}

/** Start times for a session of `length` minutes on `day`. Times inside
 *  the notice window are left out; times that run into a booked session
 *  are shown as taken. */
export function slotsFor(
  day: string,
  length: number,
  now = Date.now(),
  busy: Busy[] = [],
) {
  if (!HOURS.days.includes(weekday(day))) return [];
  const earliest = now + HOURS.noticeHours * 3_600_000;
  const taken = busy.filter((b) => b.day === day);
  const slots: Slot[] = [];
  for (let t = HOURS.open; t + length <= HOURS.close; t += HOURS.step) {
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
) => slotsFor(day, length, now, busy).some((s) => s.open);

/** True when `minutes` on `day` is a start time the booking page offers
 *  (open hours, on the half hour, with enough notice and not too far
 *  ahead), ignoring what's already booked. The server checks this before
 *  taking a booking. */
export function isOfferedTime(
  day: string,
  minutes: number,
  length: number,
  now = Date.now(),
) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isInteger(minutes)) {
    return false;
  }
  if (day > lastDay(now)) return false;
  return slotsFor(day, length, now).some((s) => s.minutes === minutes);
}
