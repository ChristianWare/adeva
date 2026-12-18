import { HOURS } from "@/lib/bookingConfig";

/** Dionna's studio hours and time off, as set on the admin's Hours &
 *  time off page. The booking page, the admin and the server all work out
 *  bookable times from these, and the site's pages say the hours in
 *  words with hoursText(). Safe for the browser. */

/** One day's first start and last end, in minutes after midnight
 *  (Arizona). */
export type DayTimes = { open: number; close: number };

export type StudioHours = {
  /** Open days: 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** The usual first start and last end, in minutes after midnight
   *  (Arizona): any open day without its own times in byDay. */
  open: number;
  close: number;
  /** Each open day's own times, by day number ("1" is Monday). Saved
   *  hours have every open day here. */
  byDay: Record<string, DayTimes>;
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
  byDay: {},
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

/** Part-day time off: 6am to 10pm, every 15 minutes. */
export const BLOCK_TIME_CHOICES = Array.from(
  { length: 65 },
  (_, i) => 6 * 60 + i * 15,
);

/** Times Dionna is away: whole days (`from` to `to`), or part of one day
 *  (`start` to `end`, minutes after midnight, with `from` and `to` the
 *  same day). The label is for her only. */
export type TimeOff = {
  id: string;
  from: string;
  to: string;
  label: string;
  start?: number;
  end?: number;
};

/** What the booking page is told about time off: never the label. */
export type OffSpan = Pick<TimeOff, "from" | "to" | "start" | "end">;

const partDay = (t: OffSpan) =>
  typeof t.start === "number" && typeof t.end === "number";

/** A whole day off (part-day time off doesn't count). */
export const isOffDay = (day: string, off: OffSpan[]) =>
  off.some((t) => !partDay(t) && day >= t.from && day <= t.to);

/** The part-day time off on a day, as minutes after midnight. */
export const blocksOn = <T extends OffSpan>(day: string, off: T[]) =>
  off.filter(
    (t): t is T & { start: number; end: number } =>
      partDay(t) && t.from === day,
  );

/** A day's hours, or null when the studio is closed that day. */
export function timesOn(h: StudioHours, weekday: number): DayTimes | null {
  if (!h.days.includes(weekday)) return null;
  return h.byDay[weekday] ?? { open: h.open, close: h.close };
}

/** Open days with the same times together, in week order. */
function sameTimes(h: StudioHours) {
  const groups: { days: number[]; open: number; close: number }[] = [];
  for (const d of [...h.days].sort((a, z) => a - z)) {
    const t = timesOn(h, d)!;
    const g = groups.find((x) => x.open === t.open && x.close === t.close);
    if (g) g.days.push(d);
    else groups.push({ days: [d], ...t });
  }
  return groups;
}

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

/** "Wednesday to Friday, 11am to 5pm", or with days that differ,
 *  "Monday, 12pm to 2pm; Wednesday to Friday, 11am to 5pm". */
export const hoursText = (h: StudioHours) =>
  sameTimes(h)
    .map(
      (g) =>
        `${daysText(g.days)}, ${clockText(g.open)} to ${clockText(g.close)}`,
    )
    .join("; ") || "By appointment";

/** "Wed–Fri, 11am–5pm", or "Mon, 12pm–2pm; Wed–Fri, 11am–5pm". */
export const hoursShort = (h: StudioHours) =>
  sameTimes(h)
    .map(
      (g) =>
        `${daysText(g.days, true)}, ${clockText(g.open)}–${clockText(g.close)}`,
    )
    .join("; ") || "By appointment";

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
  const open = num(b.open);
  const close = num(b.close);
  // Every open day gets its own times: the ones sent, or the usual ones.
  const sent = (
    b.byDay && typeof b.byDay === "object" && !Array.isArray(b.byDay)
      ? b.byDay
      : {}
  ) as Record<string, unknown>;
  const byDay: Record<string, DayTimes> = {};
  for (const d of days) {
    const t = sent[d] as Record<string, unknown> | undefined;
    byDay[d] =
      t && typeof t === "object"
        ? { open: num(t.open), close: num(t.close) }
        : { open, close };
  }
  const hours: StudioHours = {
    days,
    // The usual times: the first open day's.
    open: days.length ? byDay[days[0]].open : open,
    close: days.length ? byDay[days[0]].close : close,
    byDay,
    gap: num(b.gap),
    noticeHours: num(b.noticeHours),
    monthsAhead: num(b.monthsAhead),
  };
  if (days.length === 0) {
    return { ok: false, error: "Please choose at least one open day." };
  }
  for (const d of days) {
    const t = byDay[d];
    if (!TIME_CHOICES.includes(t.open) || !TIME_CHOICES.includes(t.close)) {
      return { ok: false, error: "Please choose the opening times again." };
    }
    if (t.close - t.open < 60) {
      return {
        ok: false,
        error: `On ${DAY_NAMES[d]}, the last session has to end at least an hour after the first starts.`,
      };
    }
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
