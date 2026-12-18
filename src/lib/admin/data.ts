import {
  HOURS,
  sessionById,
  TZ_OFFSET,
  type SessionId,
} from "@/lib/bookingConfig";
import { BUFFER, pad, todayAZ, weekday } from "@/lib/bookingTimes";
import { EVENTS, toListed, type ListedEvent } from "@/lib/events";
import { ALL_EVENTS } from "@/lib/sampleEvents";

/** SAMPLE DATA for the admin preview. Every client, booking and payment
 *  below is made up: example.com emails and 555 phone numbers. Nothing is
 *  saved; changes made in the admin last until the page is refreshed.
 *  Replace this file with the database when the real backend is built. */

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
  child?: { name: string; dob: string };
  /** Had a first session before this system existed. */
  priorFirstSession?: boolean;
  /** Booked through the website and saved: not sample data. */
  online?: boolean;
};

export type Note = { on: string; text: string };

export type AdminBooking = {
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
  /** Who the session is for, when it's a child (online bookings). */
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

export type TimeOff = { id: string; from: string; to: string; label: string };

const email = (name: string) =>
  `${name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`;
const phone = (n: number) => `(602) 555-01${pad(n)}`;

type ClientSeed = Omit<
  Client,
  "email" | "phone" | "goals" | "conditions" | "alsoListed"
> &
  Partial<Pick<Client, "goals" | "conditions" | "alsoListed">>;

const c = (n: number, seed: ClientSeed): Client => ({
  goals: [],
  conditions: [],
  alsoListed: [],
  photoRelease: false,
  ...seed,
  email: email(seed.name),
  phone: phone(n),
});

export const CLIENTS: Client[] = [
  c(1, {
    id: "c1",
    name: "Maya Thompson",
    since: "2026-11-24",
    dob: "1988-03-12",
    occupation: "Teacher",
    goals: ["More energy through the day", "Sleep through the night"],
    emergency: { name: "Chris Thompson", phone: phone(51) },
    photoRelease: true,
    intakeSignedOn: "2026-11-24",
  }),
  c(2, {
    id: "c2",
    name: "Tom Becker",
    since: "2026-11-20",
    dob: "1975-09-02",
    goals: ["Let go of old stress"],
    emergency: { name: "Anne Becker", phone: phone(52) },
    intakeSignedOn: "2026-11-20",
  }),
  c(3, {
    id: "c3",
    name: "Renee Alvarez",
    since: "2026-10-27",
    dob: "1969-01-25",
    occupation: "Bookkeeper",
    goals: ["Feel steadier day to day", "Less tension in my shoulders"],
    alsoListed: ["Diabetes"],
    emergency: { name: "Luis Alvarez", phone: phone(53) },
    photoRelease: true,
    intakeSignedOn: "2026-10-27",
  }),
  c(4, {
    id: "c4",
    name: "Priya Nair",
    since: "2026-11-05",
    dob: "1991-07-30",
    occupation: "Software designer",
    goals: ["Move more freely", "Undo desk posture"],
    emergency: { name: "Arun Nair", phone: phone(54) },
    photoRelease: true,
    intakeSignedOn: "2026-11-05",
  }),
  c(5, {
    id: "c5",
    name: "Daniel Okafor",
    since: "2026-11-25",
    dob: "1982-11-08",
    occupation: "Contractor",
    goals: [
      "Get back to feeling like myself",
      "Understand what my body is asking for",
    ],
    conditions: ["Other recent surgery"],
    emergency: { name: "Ngozi Okafor", phone: phone(55) },
    intakeSignedOn: "2026-11-25",
  }),
  c(6, {
    id: "c6",
    name: "Lena Fischer",
    since: "2026-11-09",
    dob: "1994-05-17",
    goals: ["Keep up my fascia practice from home"],
    emergency: { name: "Jonas Fischer", phone: phone(56) },
    intakeSignedOn: "2026-11-09",
  }),
  c(7, {
    id: "c7",
    name: "Grace Kim",
    since: "2026-11-12",
    dob: "1986-12-03",
    occupation: "Nurse",
    goals: ["Feel lighter emotionally", "Rest better"],
    alsoListed: ["Depression"],
    emergency: { name: "Daniel Kim", phone: phone(57) },
    intakeSignedOn: "2026-11-12",
  }),
  c(8, {
    id: "c8",
    name: "Andre Williams",
    since: "2026-10-30",
    dob: "1979-04-21",
    goals: ["Stay on top of my follow-ups"],
    emergency: { name: "Monique Williams", phone: phone(58) },
    photoRelease: true,
    intakeSignedOn: "2026-10-30",
  }),
  c(9, {
    id: "c9",
    name: "Sofia Ramirez",
    since: "2026-11-27",
    goals: ["Help Mateo settle at bedtime"],
    child: { name: "Mateo Ramirez", dob: "2022-08-14" },
    emergency: { name: "Diego Ramirez", phone: phone(59) },
    intakeSignedOn: "2026-11-27",
  }),
  c(10, {
    id: "c10",
    name: "Hannah Brooks",
    since: "2026-12-01",
    goals: [],
  }),
  c(11, {
    id: "c11",
    name: "Marcus Lee",
    since: "2026-11-30",
    dob: "1990-02-14",
    goals: ["Work through a hard year"],
    emergency: { name: "Jenny Lee", phone: phone(61) },
    intakeSignedOn: "2026-11-30",
  }),
  c(12, {
    id: "c12",
    name: "Olivia Chen",
    since: "2026-11-29",
    dob: "1997-06-09",
    occupation: "Graduate student",
    goals: ["Find the root of what I'm feeling"],
    emergency: { name: "Wei Chen", phone: phone(62) },
    photoRelease: true,
    intakeSignedOn: "2026-11-29",
  }),
  c(13, {
    id: "c13",
    name: "Jordan Ellis",
    since: "2026-11-18",
    dob: "1984-10-27",
    occupation: "Personal trainer",
    goals: ["Loosen up my hips and back"],
    emergency: { name: "Sam Ellis", phone: phone(63) },
    intakeSignedOn: "2026-11-18",
  }),
  c(14, {
    id: "c14",
    name: "Nina Petrova",
    since: "2026-12-01",
    dob: "1992-01-19",
    goals: ["Learn the maneuvers to do on my own"],
    emergency: { name: "Ivan Petrov", phone: phone(64) },
    intakeSignedOn: "2026-12-01",
  }),
  c(15, {
    id: "c15",
    name: "Aisha Rahman",
    since: "2026-12-02",
    goals: ["A calmer baby, a calmer house"],
    child: { name: "Zara Rahman", dob: "2026-06-02" },
    emergency: { name: "Omar Rahman", phone: phone(65) },
    intakeSignedOn: "2026-12-02",
  }),
  c(16, {
    id: "c16",
    name: "Elena Morales",
    since: "2026-12-02",
    dob: "1971-08-05",
    occupation: "Real estate agent",
    goals: ["More energy", "Feel balanced again"],
    conditions: ["Blood clotting disorder"],
    emergency: { name: "Rafael Morales", phone: phone(66) },
    intakeSignedOn: "2026-12-02",
  }),
  c(17, {
    id: "c17",
    name: "Carlos Mendes",
    since: "2026-11-28",
    dob: "1980-05-30",
    goals: ["See if this helps where nothing else has"],
    emergency: { name: "Ana Mendes", phone: phone(67) },
    intakeSignedOn: "2026-11-28",
  }),
  c(18, {
    id: "c18",
    name: "Beth Carter",
    since: "2026-11-21",
    dob: "1965-03-03",
    goals: ["Peace of mind"],
    emergency: { name: "Paul Carter", phone: phone(68) },
    intakeSignedOn: "2026-11-21",
  }),
];

type Seed = Omit<
  AdminBooking,
  "id" | "location" | "source" | "notes" | "depositPaid"
> &
  Partial<Pick<AdminBooking, "location" | "source" | "notes" | "depositPaid">>;

let n = 0;
/** Fills in the usual answers: studio, booked online, deposit paid (or
 *  the whole price for Zoom, which is paid in full). */
function b(seed: Seed): AdminBooking {
  const s = sessionById(seed.sessionId)!;
  const location = seed.location ?? "studio";
  n += 1;
  return {
    location,
    source: "Online",
    notes: [],
    depositPaid: location === "zoom" ? s.price : s.deposit,
    ...seed,
    id: `b${n}`,
  };
}

const done = (method: PayMethod, on: string) => ({
  status: "completed" as const,
  balance: { method, on },
});

export const BOOKINGS: AdminBooking[] = [
  // November: visit history
  b({
    clientId: "c3",
    sessionId: "bio-first",
    day: "2026-11-04",
    start: 660,
    bookedOn: "2026-10-27",
    ...done("Card", "2026-11-04"),
    flagsReviewed: true,
  }),
  b({
    clientId: "c8",
    sessionId: "bio-first",
    day: "2026-11-06",
    start: 660,
    bookedOn: "2026-10-30",
    ...done("HSA/FSA", "2026-11-06"),
  }),
  b({
    clientId: "c4",
    sessionId: "fascia",
    day: "2026-11-12",
    start: 750,
    bookedOn: "2026-11-05",
    ...done("Zelle", "2026-11-12"),
  }),
  b({
    clientId: "c6",
    sessionId: "fascia",
    location: "zoom",
    day: "2026-11-13",
    start: 660,
    bookedOn: "2026-11-09",
    status: "completed",
  }),
  b({
    clientId: "c3",
    sessionId: "bio-follow",
    day: "2026-11-18",
    start: 660,
    bookedOn: "2026-11-04",
    ...done("Card", "2026-11-18"),
    flagsReviewed: true,
  }),
  b({
    clientId: "c4",
    sessionId: "fascia",
    day: "2026-11-19",
    start: 750,
    bookedOn: "2026-11-12",
    ...done("Zelle", "2026-11-19"),
  }),
  b({
    clientId: "c7",
    sessionId: "etr-bach",
    day: "2026-11-19",
    start: 840,
    bookedOn: "2026-11-12",
    ...done("Card", "2026-11-19"),
    flagsReviewed: true,
  }),
  b({
    clientId: "c8",
    sessionId: "bio-follow",
    day: "2026-11-20",
    start: 810,
    bookedOn: "2026-11-06",
    ...done("Cash", "2026-11-20"),
  }),

  // Wed Dec 2
  b({
    clientId: "c1",
    sessionId: "bio-first",
    day: "2026-12-02",
    start: 660,
    bookedOn: "2026-11-24",
    ...done("Card", "2026-12-02"),
    clientNote: "I'll bring my supplements and my water bottle.",
    notes: [
      {
        on: "2026-12-02",
        text: "Brought 8 daily items. Wants a follow-up in two weeks.",
      },
    ],
  }),
  b({
    clientId: "c2",
    sessionId: "etr-bach",
    day: "2026-12-02",
    start: 810,
    bookedOn: "2026-11-20",
    status: "no-show",
    notes: [
      {
        on: "2026-12-02",
        text: "Didn't arrive. Texted at 1:45, no reply. Rebooked himself for Dec 9.",
      },
    ],
  }),
  b({
    clientId: "c3",
    sessionId: "bio-follow",
    day: "2026-12-02",
    start: 930,
    bookedOn: "2026-11-18",
    status: "completed",
    flagsReviewed: true,
    notes: [
      { on: "2026-12-02", text: "Forgot her wallet. Will Zelle the balance." },
    ],
  }),

  // Thu Dec 3
  b({
    clientId: "c4",
    sessionId: "fascia",
    day: "2026-12-03",
    start: 660,
    bookedOn: "2026-11-26",
    ...done("Zelle", "2026-12-03"),
  }),
  b({
    clientId: "c5",
    sessionId: "bio-first",
    day: "2026-12-03",
    start: 750,
    bookedOn: "2026-11-25",
    status: "confirmed",
    flagsReviewed: true,
    clientNote:
      "Knee surgery in September. Cleared by my surgeon for normal activity.",
  }),
  b({
    clientId: "c6",
    sessionId: "fascia",
    location: "zoom",
    day: "2026-12-03",
    start: 900,
    bookedOn: "2026-11-27",
    status: "confirmed",
  }),

  // Fri Dec 4
  b({
    clientId: "c7",
    sessionId: "etr-oils",
    day: "2026-12-04",
    start: 660,
    bookedOn: "2026-11-19",
    status: "confirmed",
    flagsReviewed: true,
  }),
  b({
    clientId: "c8",
    sessionId: "bio-follow",
    day: "2026-12-04",
    start: 810,
    bookedOn: "2026-11-20",
    status: "confirmed",
  }),
  b({
    clientId: "c9",
    sessionId: "babies",
    day: "2026-12-04",
    start: 900,
    bookedOn: "2026-11-27",
    status: "confirmed",
    clientNote: "Mateo naps at 1, so 3pm is perfect.",
  }),
  b({
    clientId: "c13",
    sessionId: "fascia",
    day: "2026-12-04",
    start: 960,
    bookedOn: "2026-11-18",
    status: "confirmed",
  }),

  // Wed Dec 9
  b({
    clientId: "c10",
    sessionId: "bio-first",
    day: "2026-12-09",
    start: 660,
    bookedOn: "2026-12-01",
    status: "confirmed",
    source: "Added by Dionna",
    depositPaid: 0,
    depositLinkSent: true,
    notes: [
      {
        on: "2026-12-01",
        text: "Booked by text. Sent the deposit link and the intake form.",
      },
    ],
  }),
  b({
    clientId: "c6",
    sessionId: "fascia",
    location: "zoom",
    day: "2026-12-09",
    start: 810,
    bookedOn: "2026-12-01",
    status: "confirmed",
  }),
  b({
    clientId: "c2",
    sessionId: "etr-bach",
    day: "2026-12-09",
    start: 900,
    bookedOn: "2026-12-02",
    status: "confirmed",
  }),

  // Thu Dec 10
  b({
    clientId: "c3",
    sessionId: "bio-follow",
    day: "2026-12-10",
    start: 660,
    bookedOn: "2026-12-02",
    status: "confirmed",
    flagsReviewed: true,
  }),
  b({
    clientId: "c4",
    sessionId: "fascia",
    day: "2026-12-10",
    start: 750,
    bookedOn: "2026-12-03",
    status: "confirmed",
  }),
  b({
    clientId: "c11",
    sessionId: "etr-oils",
    day: "2026-12-10",
    start: 840,
    bookedOn: "2026-11-30",
    status: "confirmed",
  }),

  // Fri Dec 11
  b({
    clientId: "c12",
    sessionId: "bio-first",
    day: "2026-12-11",
    start: 660,
    bookedOn: "2026-11-29",
    status: "confirmed",
  }),
  b({
    clientId: "c18",
    sessionId: "etr-bach",
    day: "2026-12-11",
    start: 810,
    bookedOn: "2026-11-21",
    status: "cancelled",
    cancelledOn: "2026-12-02",
    notes: [
      {
        on: "2026-12-02",
        text: "Cancelled from her confirmation email. Deposit kept, per the policy.",
      },
    ],
  }),
  b({
    clientId: "c13",
    sessionId: "fascia",
    day: "2026-12-11",
    start: 900,
    bookedOn: "2026-12-01",
    status: "confirmed",
  }),

  // Wed Dec 16
  b({
    clientId: "c14",
    sessionId: "fascia",
    location: "zoom",
    day: "2026-12-16",
    start: 660,
    bookedOn: "2026-12-01",
    status: "confirmed",
  }),
  b({
    clientId: "c17",
    sessionId: "bio-first",
    day: "2026-12-16",
    start: 750,
    bookedOn: "2026-11-28",
    status: "confirmed",
  }),
  b({
    clientId: "c15",
    sessionId: "babies",
    day: "2026-12-16",
    start: 900,
    bookedOn: "2026-12-02",
    status: "confirmed",
    clientNote: "Zara is 6 months. I'll be holding her the whole time.",
  }),

  // Thu Dec 17
  b({
    clientId: "c7",
    sessionId: "etr-bach",
    day: "2026-12-17",
    start: 660,
    bookedOn: "2026-12-01",
    status: "confirmed",
    flagsReviewed: true,
  }),
  b({
    clientId: "c1",
    sessionId: "bio-follow",
    day: "2026-12-17",
    start: 780,
    bookedOn: "2026-12-02",
    status: "confirmed",
  }),
  b({
    clientId: "c4",
    sessionId: "fascia",
    day: "2026-12-17",
    start: 870,
    bookedOn: "2026-12-03",
    status: "confirmed",
  }),

  // Fri Dec 18
  b({
    clientId: "c16",
    sessionId: "bio-first",
    day: "2026-12-18",
    start: 660,
    bookedOn: "2026-12-02",
    status: "confirmed",
    clientNote:
      "I take a daily blood thinner. Happy to talk before the session.",
  }),
  b({
    clientId: "c6",
    sessionId: "fascia",
    location: "zoom",
    day: "2026-12-18",
    start: 810,
    bookedOn: "2026-12-01",
    status: "confirmed",
  }),
  b({
    clientId: "c8",
    sessionId: "bio-follow",
    day: "2026-12-18",
    start: 900,
    bookedOn: "2026-12-02",
    status: "confirmed",
  }),

  // Wed Dec 23
  b({
    clientId: "c13",
    sessionId: "fascia",
    day: "2026-12-23",
    start: 660,
    bookedOn: "2026-12-01",
    status: "confirmed",
  }),
  b({
    clientId: "c10",
    sessionId: "etr-oils",
    day: "2026-12-23",
    start: 750,
    bookedOn: "2026-12-01",
    status: "confirmed",
    source: "Added by Dionna",
    depositPaid: 0,
    depositLinkSent: true,
  }),
  b({
    clientId: "c3",
    sessionId: "bio-follow",
    day: "2026-12-23",
    start: 900,
    bookedOn: "2026-12-02",
    status: "confirmed",
    flagsReviewed: true,
  }),
];

export const TIME_OFF: TimeOff[] = [
  { id: "t1", from: "2026-12-24", to: "2026-12-25", label: "Christmas" },
  { id: "t2", from: "2026-12-31", to: "2027-01-01", label: "New Year" },
];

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
export const priceOf = (bk: AdminBooking) => sessionById(bk.sessionId)!.price;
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

/** A day `n` days after `day`. */
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00${TZ_OFFSET}`);
  d.setUTCDate(d.getUTCDate() + n);
  return todayAZ(d);
}

/** Minutes kept clear between sessions. */
export { BUFFER };

export const isOff = (day: string, timeOff: TimeOff[]) =>
  timeOff.some((t) => day >= t.from && day <= t.to);

export const isOpenDay = (day: string, timeOff: TimeOff[]) =>
  HOURS.days.includes(weekday(day)) && !isOff(day, timeOff);

/** Start times still free on a day for a session of `length` minutes,
 *  keeping the gap between sessions. */
export function freeTimes(
  day: string,
  length: number,
  bookings: AdminBooking[],
  timeOff: TimeOff[],
  skipId?: string,
) {
  if (!isOpenDay(day, timeOff)) return [];
  const taken = bookings
    .filter(
      (bk) =>
        bk.day === day &&
        bk.id !== skipId &&
        bk.status !== "cancelled" &&
        bk.status !== "no-show",
    )
    .map((bk) => [bk.start - BUFFER, endOf(bk) + BUFFER]);
  const out: number[] = [];
  for (let t = HOURS.open; t + length <= HOURS.close; t += HOURS.step) {
    if (!taken.some(([s, e]) => t < e && t + length > s)) out.push(t);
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
   *  tickets: sold here through Square (sample events only, for now). */
  mode: "link" | "text" | "tickets";
  spots?: number;
  sold?: number;
  draft?: boolean;
  /** Added in the admin and saved, so it can be changed or deleted. */
  saved?: boolean;
};

/** The site's events with sample sign-up numbers for the ones that would
 *  sell tickets here. */
export function adminEvents(): AdminEvent[] {
  const sold = [12, 7, 9, 4, 3, 2];
  let i = 0;
  return ALL_EVENTS(EVENTS).map((e) => {
    const listed = toListed(e);
    if (e.href) return { ...listed, mode: "link" as const };
    const spots = e.kind === "training" ? 8 : 20;
    const k = sold[i++ % sold.length];
    return {
      ...listed,
      mode: "tickets" as const,
      spots,
      sold: Math.min(k, spots),
    };
  });
}
