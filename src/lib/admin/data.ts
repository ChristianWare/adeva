import {
  sessionById,
  TZ_OFFSET,
  type SessionId,
} from "@/lib/bookingConfig";
import {
  BUFFER,
  formatTime,
  pad,
  todayAZ,
  weekday,
} from "@/lib/bookingTimes";
import {
  blocksOn,
  isOffDay,
  SLOT_STEP,
  timesOn,
  type StudioHours,
  type TimeOff,
} from "@/lib/hours";
import { EVENTS, toListed, type ListedEvent } from "@/lib/events";

/** The admin's types and helpers. The bookings, clients and events
 *  themselves come from the database (see components/admin/store.tsx). */

export type BookingStatus = "confirmed" | "completed" | "cancelled" | "no-show";
export type PayMethod = "Card" | "Cash" | "Zelle" | "HSA/FSA";
export const PAY_METHODS: PayMethod[] = ["Card", "Cash", "Zelle", "HSA/FSA"];

export type Client = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** First booked on (YYYY-MM-DD). */
  since: string;
  dob?: string;
  occupation?: string;
  goals: string[];
  /** Boxes checked on the health checklist. */
  conditions: string[];
  /** Anything else they listed. */
  alsoListed: string[];
  emergency?: { name: string; phone: string; relation?: string };
  photoRelease?: boolean;
  /** The day the intake and consent form was signed, while it's good to
   *  use (signed in the last year, on today's wording). */
  intakeSignedOn?: string;
  /** Their form, for saved clients: whether it's good to use, when it
   *  was last signed, and the link to fill it in. */
  form?: {
    state: "valid" | "none" | "expired" | "outdated";
    signedOn?: string;
    /** Marked as signed on paper (no online copy). */
    paper?: boolean;
    /** The fill-in page, with its key. */
    link: string;
  };
  medications?: string;
  allergies?: string;
  /** Dionna's notes about them. Only for the owner's login. */
  notes?: string;
  /** When they were moved to Trash (ISO), with their bookings. */
  deletedAt?: string;
  child?: { name: string; dob: string };
  /** Had a first session before this system existed. */
  priorFirstSession?: boolean;
  /** Booked through the website and saved: not sample data. */
  online?: boolean;
};

export type Note = { on: string; text: string };

export type AdminBooking = {
  /** When it was deleted (ISO): it's under Bookings > Deleted until it's
   *  removed for good, 30 days on. */
  deletedAt?: string;
  id: string;
  clientId: string;
  sessionId: SessionId;
  day: string;
  /** Minutes after midnight, Arizona time. */
  start: number;
  location: "studio" | "zoom";
  status: BookingStatus;
  bookedOn: string;
  /** When it was booked, exactly (saved bookings). */
  bookedAt?: string;
  /** Their first visit with Dionna (saved bookings). */
  firstVisit?: boolean;
  source: "Online" | "Added by Dionna";
  /** What the session costs for this booking (0: no charge). Left out,
   *  the session's own price. */
  price?: number;
  /** A discount code used, and the dollars it took off the price. */
  discount?: { code: string; amount: number };
  /** Paid online through Square when booking, or taken in person when
   *  Dionna added the booking (then depositMethod says how). */
  depositPaid: number;
  /** How a deposit taken in person was paid. Online ones are by card. */
  depositMethod?: PayMethod;
  /** A manual booking waiting on its deposit link. */
  depositLinkSent?: boolean;
  /** The rest, collected at the visit. */
  balance?: { method: PayMethod; on: string };
  /** Health flags looked over before the session. */
  flagsReviewed?: boolean;
  clientNote?: string;
  notes: Note[];
  cancelledOn?: string;
  /** Booked through the website and saved: not sample data. */
  online?: boolean;
  /** Paid with a Square test card. */
  testMode?: boolean;
  /** The days (YYYY-MM-DD) each email went to the client, for saved
   *  bookings: the confirmation, the 3-day and day-before reminders, and
   *  the day-after thank-you. */
  sent?: {
    confirmation?: string;
    soon?: string;
    tomorrow?: string;
    thankYou?: string;
  };
  /** Who the session is for, when it's a child: the client is the
   *  parent. The date of birth can be empty on one Dionna added. */
  child?: { name: string; dob: string };
  receiptUrl?: string;
  /** Our own receipt page for this booking (saved bookings). */
  receiptPath?: string;
  /** The balance was paid by card through Square (a link, or a card
   *  Dionna typed in). */
  balanceOnline?: boolean;
  /** Money sent back to the client's card. */
  refund?: { amount: number; on: string };
  /** A payment link sent to the client and not paid yet. */
  payLink?: {
    path: string;
    amount: number;
    kind: "deposit" | "full" | "balance";
    emailed: boolean;
    on: string;
  };
};

export type { TimeOff } from "@/lib/hours";

/* ---------- Helpers ---------- */

/** Short names for lists and rows. */
const SHORT: Record<SessionId, string> = {
  "bio-first": "Biomagnetic · First session",
  "bio-follow": "Biomagnetic · Follow-up",
  fascia: "Fascia Maneuvers · One-on-one",
  "etr-oils": "Emotional Trauma Release · Essential oils",
  "etr-bach": "Emotional Trauma Release · Bach flowers",
  babies: "Babies & Children",
};

export const sessionShort = (id: SessionId) => SHORT[id];
export const priceOf = (bk: AdminBooking) =>
  bk.price ?? sessionById(bk.sessionId)!.price;
export const lengthOf = (bk: AdminBooking) => sessionById(bk.sessionId)!.length;
export const endOf = (bk: AdminBooking) => bk.start + lengthOf(bk);

export const atMs = (day: string, minutes: number) =>
  Date.parse(
    `${day}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00${TZ_OFFSET}`,
  );

/** What's still to collect at the visit. */
export function owed(bk: AdminBooking) {
  if (bk.status === "cancelled" || bk.status === "no-show") return 0;
  if (bk.balance) return 0;
  return priceOf(bk) - bk.depositPaid;
}

/** Done, or over and not marked otherwise: sessions count as done on
 *  their own once they end (the morning job then marks them done). */
export const isDone = (bk: AdminBooking, now: number) =>
  bk.status === "completed" ||
  (bk.status === "confirmed" && atMs(bk.day, endOf(bk)) < now);

/** What's left to collect for a session that's over. */
export const dueNow = (bk: AdminBooking, now: number) =>
  isDone(bk, now) ? owed(bk) : 0;

/** Everything a client checked or listed on the health form. */
export const flagsOf = (cl: Client | undefined) =>
  cl ? [...cl.conditions, ...cl.alsoListed] : [];

export const money = (dollars: number): string =>
  dollars < 0
    ? `−${money(-dollars)}`
    : `$${dollars.toLocaleString("en-US", {
        minimumFractionDigits: Number.isInteger(dollars) ? 0 : 2,
        maximumFractionDigits: 2,
      })}`;

export const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

/** "Dec 3, 2026" from "2026-12-03". */
export function shortDate(day: string, year = false) {
  return new Date(`${day}T12:00:00${TZ_OFFSET}`).toLocaleDateString("en-US", {
    timeZone: "America/Phoenix",
    month: "short",
    day: "numeric",
    ...(year && { year: "numeric" }),
  });
}

export function ageOf(dob: string, today: string) {
  const [y, m, d] = dob.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  const months = (ty - y) * 12 + (tm - m) - (td < d ? 1 : 0);
  if (months < 24) return `${months} months old`;
  return `${Math.floor(months / 12)} years old`;
}

/** How long something in Trash can still be restored, in days. */
export const KEEP_DELETED_DAYS = 30;

/** The day (Arizona) something moved to Trash at `deletedAt` (ISO) is
 *  removed for good. */
export const goneOn = (deletedAt: string) =>
  addDays(todayAZ(new Date(deletedAt)), KEEP_DELETED_DAYS);

/** A day `n` days after `day`. */
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00${TZ_OFFSET}`);
  d.setUTCDate(d.getUTCDate() + n);
  return todayAZ(d);
}

/** Minutes kept clear between sessions. */
export { BUFFER };

/** A whole day off (not part-day time off). */
export const isOff = (day: string, timeOff: TimeOff[]) =>
  isOffDay(day, timeOff);

/** A start time Dionna can pick in the admin. `why` says when it's
 *  outside what clients can book online (she can still book it). */
export type TimeChoice = { t: number; why?: string };

/** Admin times run 6am to 10pm, every 15 minutes. */
const ADMIN_FIRST = 6 * 60;
const ADMIN_LAST = 22 * 60;
const ADMIN_STEP = 15;

/** "1:00–2:00 pm" */
export const spanText = (start: number, end: number) => {
  const a = formatTime(start);
  const z = formatTime(end);
  return a.slice(-2) === z.slice(-2) ? `${a.slice(0, -3)}–${z}` : `${a}–${z}`;
};

/** The whole day off covering `day`, if any. */
export const offDayOf = (day: string, timeOff: TimeOff[]) =>
  timeOff.find((t) => t.start === undefined && day >= t.from && day <= t.to);

/** Start times Dionna can book on a day for a session of `length`
 *  minutes: any time that doesn't run into another booking (keeping her
 *  gap), on any day. Times clients couldn't book online (closed days,
 *  time off, outside that day's hours) come with the reason. */
export function adminTimes(
  day: string,
  length: number,
  bookings: AdminBooking[],
  timeOff: TimeOff[],
  hours: StudioHours,
  skipId?: string,
): TimeChoice[] {
  const taken = bookings
    .filter(
      (bk) =>
        bk.day === day &&
        bk.id !== skipId &&
        bk.status !== "cancelled" &&
        bk.status !== "no-show",
    )
    .map((bk) => [bk.start - hours.gap, endOf(bk) + hours.gap]);
  const dayOff = offDayOf(day, timeOff);
  const times = timesOn(hours, weekday(day));
  const blocks = blocksOn(day, timeOff);
  const out: TimeChoice[] = [];
  for (let t = ADMIN_FIRST; t + length <= ADMIN_LAST; t += ADMIN_STEP) {
    if (taken.some(([s, e]) => t < e && t + length > s)) continue;
    const block = blocks.find(
      (b) => t < b.end + hours.gap && t + length > b.start - hours.gap,
    );
    const why = dayOff
      ? `That day is time off (${dayOff.label})`
      : !times
        ? "You're closed that day"
        : block
          ? `It runs into your time off, ${spanText(block.start, block.end)} (${block.label})`
          : t < times.open || t + length > times.close
            ? "It's outside your hours that day"
            : t % SLOT_STEP
              ? "Clients only see times on the hour and half hour"
              : undefined;
    out.push(why ? { t, why } : { t });
  }
  return out;
}

export const byWhen = (a: AdminBooking, z: AdminBooking) =>
  a.day.localeCompare(z.day) || a.start - z.start;

/* ---------- Money ---------- */

export type Payment = {
  id: string;
  bookingId: string;
  clientId: string;
  on: string;
  kind: "Deposit" | "Balance" | "Paid in full" | "Tickets" | "Refund";
  method: PayMethod;
  amount: number;
  online: boolean;
  /** Event tickets bought on the site (no booking or client). */
  ticket?: { eventId: string; title: string; name: string; quantity: number };
  /** Kept after its booking, client or event was deleted for good: who
   *  paid, and for what. */
  kept?: { name: string; what: string };
};

/** Every payment, read off the bookings: deposits online, balances at
 *  the visit. Newest first. */
export function paymentsFrom(bookings: AdminBooking[]): Payment[] {
  const out: Payment[] = [];
  for (const bk of bookings) {
    const price = priceOf(bk);
    if (bk.depositPaid > 0) {
      out.push({
        id: `${bk.id}-d`,
        bookingId: bk.id,
        clientId: bk.clientId,
        on: bk.bookedOn,
        kind: bk.depositPaid >= price ? "Paid in full" : "Deposit",
        method: bk.depositMethod ?? "Card",
        amount: bk.depositPaid,
        online: !bk.depositMethod,
      });
    }
    if (bk.balance) {
      out.push({
        id: `${bk.id}-b`,
        bookingId: bk.id,
        clientId: bk.clientId,
        on: bk.balance.on,
        kind: "Balance",
        method: bk.balance.method,
        amount: price - bk.depositPaid,
        online: Boolean(bk.balanceOnline),
      });
    }
    // Money sent back counts against what came in.
    if (bk.refund) {
      out.push({
        id: `${bk.id}-r`,
        bookingId: bk.id,
        clientId: bk.clientId,
        on: bk.refund.on,
        kind: "Refund",
        method: "Card",
        amount: -bk.refund.amount,
        online: true,
      });
    }
  }
  return out.sort((a, z) => z.on.localeCompare(a.on));
}

/* ---------- Events ---------- */

export type AdminEvent = ListedEvent & {
  /** link: a host sells the tickets · text: people text Dionna to join ·
   *  tickets: sold here through Square. */
  mode: "link" | "text" | "tickets";
  spots?: number;
  sold?: number;
  draft?: boolean;
  /** Added in the admin and saved, so it can be changed or deleted. */
  saved?: boolean;
  /** How many photos were picked for it. `photos` always has one, a
   *  stand-in when none were. */
  photoCount?: number;
  /** When it was moved to Trash (ISO). */
  deletedAt?: string;
};

/** The events written into the site's code (lib/events.ts), as the
 *  admin lists them. Ones added in the admin come from the database. */
export function codeEvents(): AdminEvent[] {
  return EVENTS.map((e) => ({
    ...toListed(e),
    mode: e.href ? ("link" as const) : ("text" as const),
  }));
}

/** "Ava, Ben and Carla", or "Ava, Ben, Carla and 4 more". */
export function listNames(names: string[], show = 8) {
  if (names.length <= 1) return names[0] ?? "";
  if (names.length <= show) {
    return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  }
  return `${names.slice(0, show).join(", ")} and ${names.length - show} more`;
}
