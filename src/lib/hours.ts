import { HOURS } from "@/lib/bookingConfig";

/** Dionna's studio hours and time off, as set on the admin's Hours &
 *  time off page. The booking page, the admin and the server all work out
 *  bookable times from these, and the site's pages say the hours in
 *  words with hoursText(). Safe for the browser. */

export type StudioHours = {
  /** Open days: 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** First start and last end, in minutes after midnight (Arizona). */
  open: number;
  close: number;
  /** Minutes kept free before and after each session. */
  gap: number;
  /** Hours of notice needed to book online. */
  noticeHours: number;
  /** How many months ahead the booking calendar goes. */
  monthsAhead: number;
};

/** Minutes between the start times offered. */
export const SLOT_STEP = HOURS.step;

export const DEFAULT_HOURS: StudioHours = {
  days: HOURS.days,
  open: HOURS.open,
  close: HOURS.close,
  gap: 15,
  noticeHours: HOURS.noticeHours,
  monthsAhead: HOURS.monthsAhead,
};

/** The choices the Hours page offers, which are also all the server
 *  accepts. */
export const GAP_CHOICES = [0, 15, 30, 45, 60];
export const NOTICE_CHOICES = [12, 24, 48, 72];
export const AHEAD_CHOICES = [1, 2, 3, 6];
/** 7am to 9pm, on the half hour. */
export const TIME_CHOICES = Array.from(
  { length: 29 },
  (_, i) => 7 * 60 + i * 30,
);

/** Days Dionna is away. The label is for her only. */
export type TimeOff = { id: string; from: string; to: string; label: string };

export const isOffDay = (day: string, off: Pick<TimeOff, "from" | "to">[]) =>
  off.some((t) => day >= t.from && day <= t.to);

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** "Wednesday to Friday", "Monday, Wednesday and Friday", "Tuesday". */
export function daysText(days: number[], short = false) {
  const name = (d: number) => (short ? DAY_NAMES[d].slice(0, 3) : DAY_NAMES[d]);
  const list = [...days].sort((a, z) => a - z);
  if (list.length === 0) return "By appointment";
  if (list.length === 1) return name(list[0]);
  const together = list.every((d, i) => i === 0 || d === list[i - 1] + 1);
  if (together && list.length > 2) {
    return `${name(list[0])}${short ? "–" : " to "}${name(list.at(-1)!)}`;
  }
  const names = list.map(name);
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** 660 as "11am", 690 as "11:30am". */
export function clockText(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const h12 = ((h + 11) % 12) + 1;
  return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
}

/** "Wednesday to Friday, 11am to 5pm". */
export const hoursText = (h: StudioHours) =>
  `${daysText(h.days)}, ${clockText(h.open)} to ${clockText(h.close)}`;

/** "Wed–Fri, 11am–5pm". */
export const hoursShort = (h: StudioHours) =>
  `${daysText(h.days, true)}, ${clockText(h.open)}–${clockText(h.close)}`;

/** Checks hours sent from the admin: the cleaned hours, or what's
 *  wrong. */
export function readHours(
  v: unknown,
): { ok: true; hours: StudioHours } | { ok: false; error: string } {
  if (!v || typeof v !== "object" || Array.isArray(v)) {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  const b = v as Record<string, unknown>;
  const num = (x: unknown) => (typeof x === "number" ? x : Number(x));
  const days = Array.isArray(b.days)
    ? [...new Set(b.days.map(num))]
        .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        .sort((a, z) => a - z)
    : [];
  const hours: StudioHours = {
    days,
    open: num(b.open),
    close: num(b.close),
    gap: num(b.gap),
    noticeHours: num(b.noticeHours),
    monthsAhead: num(b.monthsAhead),
  };
  if (days.length === 0) {
    return { ok: false, error: "Please choose at least one open day." };
  }
  if (
    !TIME_CHOICES.includes(hours.open) ||
    !TIME_CHOICES.includes(hours.close)
  ) {
    return { ok: false, error: "Please choose the opening times again." };
  }
  if (hours.close - hours.open < 60) {
    return {
      ok: false,
      error:
        "The last session has to end at least an hour after the first starts.",
    };
  }
  if (
    !GAP_CHOICES.includes(hours.gap) ||
    !NOTICE_CHOICES.includes(hours.noticeHours) ||
    !AHEAD_CHOICES.includes(hours.monthsAhead)
  ) {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  return { ok: true, hours };
}

/** Hours that were saved before, with today's defaults for anything
 *  missing or not right. */
export function asHours(v: unknown): StudioHours {
  if (!v || typeof v !== "object") return DEFAULT_HOURS;
  const read = readHours({ ...DEFAULT_HOURS, ...(v as object) });
  return read.ok ? read.hours : DEFAULT_HOURS;
}
