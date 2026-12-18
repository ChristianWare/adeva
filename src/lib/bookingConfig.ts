/** Everything the booking tool needs to know, in one place. This is a
 *  preview: nothing is saved and no card is charged. Lines marked
 *  PLACEHOLDER are guesses until Dionna confirms them. */

export type SessionId =
  "bio-first" | "bio-follow" | "fascia" | "etr-oils" | "etr-bach" | "babies";

export type Session = {
  id: SessionId;
  group: string;
  name: string;
  /** Minutes. */
  length: number;
  lengthLabel: string;
  /** Dollars. */
  price: number;
  deposit: number;
  /** Fascia can be in the studio or on Zoom. */
  zoom?: boolean;
  /** Biomagnetic sessions: pacemaker, implanted device or pregnancy stops
   *  the booking. */
  biomagnetic?: boolean;
  /** Follow-ups are for clients who've had a first session. */
  returningOnly?: boolean;
  /** Always booked for a child. */
  childOnly?: boolean;
  note?: string;
};

export const SESSIONS: Session[] = [
  {
    id: "bio-first",
    group: "Biomagnetic Adjustment Therapy",
    name: "First session",
    length: 120,
    lengthLabel: "About 2 hours",
    price: 275,
    deposit: 100,
    biomagnetic: true,
    note: "Bring up to 10 things you use every day",
  },
  {
    id: "bio-follow",
    group: "Biomagnetic Adjustment Therapy",
    name: "Follow-up",
    length: 60,
    lengthLabel: "1 hour",
    price: 150,
    deposit: 75,
    biomagnetic: true,
    returningOnly: true,
    note: "After a first session",
  },
  {
    id: "fascia",
    group: "Human Garage Fascia Maneuvers",
    name: "One-on-one",
    length: 60,
    lengthLabel: "1 hour",
    price: 175,
    deposit: 75,
    zoom: true,
    note: "In the studio or on Zoom",
  },
  {
    id: "etr-oils",
    group: "Emotional Trauma Release",
    name: "With essential oils",
    length: 120,
    lengthLabel: "Up to 2 hours",
    price: 200,
    deposit: 75,
  },
  {
    id: "etr-bach",
    group: "Emotional Trauma Release",
    name: "With Bach flowers",
    length: 90,
    lengthLabel: "About 1.5 hours",
    price: 175,
    deposit: 75,
  },
  {
    id: "babies",
    group: "Babies & Children",
    name: "Session for your child",
    length: 60,
    lengthLabel: "1 hour",
    price: 125,
    deposit: 75,
    biomagnetic: true,
    childOnly: true,
    note: "From 4 weeks old, with a parent in the room",
  },
];

/** One line under each service's name in the booking tool, from the
 *  Services page copy. */
export const GROUP_BLURB: Record<string, string> = {
  "Biomagnetic Adjustment Therapy":
    "Rest on the table, fully clothed, while gentle magnets are placed on your body.",
  "Human Garage Fascia Maneuvers":
    "Slow, gentle movements and breaths that help your body let go of tension.",
  "Emotional Trauma Release":
    "A quiet, supported space to release stored stress, tension and emotion.",
  "Babies & Children":
    "Gentle sessions at your child's pace, with a parent in the room.",
};

export const sessionById = (id: string | null | undefined) =>
  SESSIONS.find((s) => s.id === id);

/** PLACEHOLDER: Zoom sessions are paid in full when booking, so there's no
 *  balance to collect after the call. */
export const ZOOM_PAID_IN_FULL = true;

/** Studio hours, Arizona time (no daylight saving). */
export const HOURS = {
  /** 0 = Sunday … 6 = Saturday. */
  days: [3, 4, 5],
  open: 11 * 60,
  close: 17 * 60,
  /** Minutes between possible start times. */
  step: 30,
  /** Hours of notice needed to book. */
  noticeHours: 24,
  /** How many months ahead can be booked. */
  monthsAhead: 3,
};

export const TZ_OFFSET = "-07:00";

/** Health checklist. The first three stop a Biomagnetic booking. */
export const STOP_CONDITIONS = [
  "Pacemaker",
  "Insulin pump",
  "Neurostimulator",
  "Other implanted electronic device",
  "Pregnancy",
  "Recent chemotherapy",
  "Heart bypass surgery",
];

export const OTHER_CONDITIONS = [
  "Other recent surgery",
  "Blood clotting disorder",
  "Cancer diagnosis",
  "Open wounds",
  "Severe osteoporosis",
];

export const DIAGNOSES = ["Depression", "Diabetes"];

export const POLICY =
  "Deposits are non-refundable and go toward your session. Reschedule up to 24 hours ahead and your deposit carries over. You can cancel any time, but the deposit isn't refunded. Within 24 hours, deposits and payments aren't refunded.";

/** A booking's `environment`: "sandbox" or "production" for online
 *  bookings (which Square), "admin" for one Dionna added, and
 *  "admin-sandbox" once a test card paid for one she added. */
export const isTestEnv = (env: string) => env.endsWith("sandbox");
export const isAdminAdded = (env: string) => env.startsWith("admin");

/** For sessions paid in full ahead (by choice, or on Zoom): what's
 *  refunded if they cancel. A default until Dionna confirms it. */
export const FULL_PAYMENT_POLICY =
  "Paid in full? Cancel 24 hours or more ahead and everything except the deposit is refunded to your card. Within 24 hours, payments aren't refunded.";

/** The policy for a booking, with the full-payment line once it's paid
 *  in full. */
export const policyFor = (paid: number, price: number) =>
  paid > 0 && paid >= price ? `${POLICY} ${FULL_PAYMENT_POLICY}` : POLICY;
