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

export function formatTime(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}:${pad(m)} ${h < 12 ? "am" : "pm"}`;
}

/** A small, steady hash, so the sample "already booked" times stay the
 *  same each time the page loads. */
function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export type Slot = { minutes: number; open: boolean };

/** Start times for a session of `length` minutes on `day`. Times inside
 *  the notice window are left out; a few are shown as already booked so
 *  the preview looks real. */
export function slotsFor(day: string, length: number, now = Date.now()) {
  if (!HOURS.days.includes(weekday(day))) return [];
  const earliest = now + HOURS.noticeHours * 3_600_000;
  const slots: Slot[] = [];
  for (let t = HOURS.open; t + length <= HOURS.close; t += HOURS.step) {
    const at = Date.parse(
      `${day}T${pad(Math.floor(t / 60))}:${pad(t % 60)}:00${TZ_OFFSET}`,
    );
    if (at < earliest) continue;
    slots.push({ minutes: t, open: hash(`${day}-${t}`) % 4 !== 0 });
  }
  return slots;
}

export const hasOpenSlot = (day: string, length: number, now?: number) =>
  slotsFor(day, length, now).some((s) => s.open);
