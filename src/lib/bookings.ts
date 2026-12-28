import "server-only";
import type {
  Booking as BookingRow,
  DiscountCode,
  PaymentLink,
  Prisma,
} from "@prisma/client";
import type {
  AdminBooking,
  BookingStatus,
  Client,
  Note,
  PayMethod,
} from "@/lib/admin/data";
import {
  isAdminAdded,
  isTestEnv,
  sessionById,
  ZOOM_PAID_IN_FULL,
  type SessionId,
} from "@/lib/bookingConfig";
import {
  checkRequest,
  digits,
  dueToday,
  isEmail,
  isRelation,
  type BookingRequest,
  type IntakeForm,
} from "@/lib/bookingRequest";
import {
  busyFor,
  formatDay,
  formatTime,
  isOfferedTime,
  todayAZ,
  type Busy,
} from "@/lib/bookingTimes";
import {
  asStoredIntake,
  formPath,
  formState,
  stampIntake,
  type SignedFrom,
} from "@/lib/intake";
import { formAttachment, receiptAttachment } from "@/lib/pdf/render";
import { getVenue } from "@/lib/venue";
import { receiptPath } from "@/lib/receiptKey";
import { db } from "@/lib/db";
import { clientEmail, ownerEmail, type BookingEmailData } from "@/lib/email/booking";
import { sendEmail } from "@/lib/email/send";
import { createPayment, declineMessage } from "@/lib/square/api";
import { getSquareAccess } from "@/lib/square/connection";
import { SquareError } from "@/lib/square/http";
import { readTimeOff } from "@/lib/timeOff";
import { primeSite, site as business } from "@/lib/siteSettings";
import { purgeTrash } from "@/lib/trash";
import { findUsable, ruleOf } from "@/lib/discountCodes";
import { sessionTotals } from "@/lib/discounts";

/** Online bookings: what's taken, booking and paying in one step, and the
 *  saved bookings as the admin shows them. */

/** How long a time is held while the card is being charged. */
const HOLD_MS = 5 * 60_000;

/** Statuses that keep a time taken. Cancelled ones free it again. */
const TAKEN = ["confirmed", "completed", "no-show"];

export const takenWhere = (now: Date): Prisma.BookingWhereInput => ({
  // A deleted booking frees its time.
  deletedAt: null,
  OR: [
    { status: { in: TAKEN } },
    { status: "holding", holdUntil: { gt: now } },
  ],
});

/** Everything booked between two days (YYYY-MM-DD), with Dionna's gap
 *  around each. No names or details: this goes to the public booking
 *  page. */
export async function busyBetween(
  from: string,
  to: string,
  gap: number,
): Promise<Busy[]> {
  const rows = await db.booking.findMany({
    where: { day: { gte: from, lte: to }, ...takenWhere(new Date()) },
    select: { day: true, start: true, length: true },
  });
  return rows.map((r) => busyFor(r.day, r.start, r.length, gap));
}

export type BookResult =
  | {
      ok: true;
      id: string;
      paid: number;
      receiptUrl: string | null;
      testMode: boolean;
      emailed: boolean;
      /** Their form isn't on file (or is out of date): the confirmation
       *  has a link to fill it in. */
      needsForm: boolean;
    }
  | { ok: false; status: number; error: string; taken?: boolean };

const pick = (s: unknown, max = 300) =>
  typeof s === "string" ? s.trim().slice(0, max) : "";

const list = (v: unknown) =>
  Array.isArray(v)
    ? v
        .map((x) => pick(x, 200))
        .filter(Boolean)
        .slice(0, 20)
    : [];

/** An intake form from the browser, each answer trimmed to size. */
export function readIntake(intake: Record<string, unknown>): IntakeForm {
  return {
    dob: pick(intake.dob, 10),
    address: pick(intake.address, 300),
    occupation: pick(intake.occupation, 120),
    goals: list(intake.goals),
    conditions: list(intake.conditions),
    otherCondition: pick(intake.otherCondition, 300),
    diagnoses: list(intake.diagnoses),
    otherDiagnosis: pick(intake.otherDiagnosis, 300),
    medications: pick(intake.medications, 600),
    allergies: pick(intake.allergies, 600),
    emName: pick(intake.emName, 120),
    emRelation: isRelation(intake.emRelation) ? intake.emRelation : "",
    emPhone: pick(intake.emPhone, 40),
    waiver: intake.waiver === true,
    photo: intake.photo === "yes" || intake.photo === "no" ? intake.photo : "",
    signature: pick(intake.signature, 120),
  };
}

/** Tidies what the browser sent into a request, without trusting any of
 *  it. Missing or odd fields become empty, and checkRequest decides. */
export function readRequest(body: unknown): BookingRequest | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const obj = (v: unknown) =>
    v && typeof v === "object" ? (v as Record<string, unknown>) : null;

  const contact = obj(b.contact);
  const child = obj(b.child);
  const intake = obj(b.intake);
  return {
    token: pick(b.token, 2000),
    payInFull: b.payInFull === true,
    sessionId: pick(b.sessionId, 40) as SessionId,
    location: b.location === "zoom" ? "zoom" : "studio",
    who: b.who === "me" || b.who === "child" ? b.who : null,
    firstVisit: typeof b.firstVisit === "boolean" ? b.firstVisit : null,
    hadFirst: b.hadFirst === true,
    day: pick(b.day, 10),
    time: typeof b.time === "number" ? b.time : NaN,
    contact: {
      name: pick(contact?.name, 120),
      email: pick(contact?.email, 200).toLowerCase(),
      phone: pick(contact?.phone, 40),
    },
    child: child
      ? {
          name: pick(child.name, 120),
          dob: pick(child.dob, 10),
          stayInRoom: child.stayInRoom === true,
        }
      : null,
    intake: intake ? readIntake(intake) : null,
    notes: pick(b.notes, 2000),
    agree: b.agree === true,
    code: pick(b.code, 40),
  };
}

const TAKEN_MESSAGE =
  "Someone just booked that time. Please pick another, and your card won't be charged.";

/** Holds the time, charges the card, then confirms the booking and sends
 *  both emails. If the charge fails, the hold is let go. */
export async function bookAndPay(
  r: BookingRequest,
  origin: string,
  from: SignedFrom | null = null,
): Promise<BookResult> {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const checked = checkRequest(r);
  if (!checked.ok) return { ok: false, status: 400, error: checked.error };
  const { session, forChild, isFirst } = checked;
  // A discount code comes off the price; the deposit stays the same
  // unless the new price is lower, and at $0 nothing is charged.
  const zoomFull = Boolean(
    session.zoom && r.location === "zoom" && ZOOM_PAID_IN_FULL,
  );
  let code: DiscountCode | null = null;
  if (r.code) {
    const found = await findUsable(
      r.code,
      { kind: "session", sessionId: session.id, day: r.day },
      { email: r.contact.email },
    );
    if (!found.ok) return { ok: false, status: 400, error: found.error };
    code = found.row;
  }
  const totals = sessionTotals(
    session.price,
    session.deposit,
    zoomFull || r.payInFull,
    code ? ruleOf(code) : null,
  );
  const free = totals.today === 0;
  if (!free && !r.token) {
    return { ok: false, status: 400, error: "Please enter your card details." };
  }
  // Her hours and time off as they are now, not as the page had them.
  const hours = business().hours;
  if (
    !isOfferedTime(
      r.day,
      r.time,
      session.length,
      Date.now(),
      hours,
      await readTimeOff(),
    )
  ) {
    return {
      ok: false,
      status: 409,
      taken: true,
      error: "That time can't be booked any more. Please pick another.",
    };
  }

  const access = free ? null : await getSquareAccess();
  if (!free && !access?.locationId) {
    return {
      ok: false,
      status: 503,
      error: `Online payments aren't set up right now. Please text Dionna to book.`,
    };
  }
  const environment = access?.environment ?? "production";

  const price = totals.price;
  const amount = totals.today;
  const child = forChild && r.child ? { name: r.child.name, dob: r.child.dob } : null;
  const intake: IntakeForm | null = isFirst ? r.intake : null;
  const now = new Date();
  // The form with what they agreed to, word for word, when and where.
  const stamped = intake ? stampIntake(intake, "booking", from, now) : null;

  // 1. Hold the time. The lock makes two people paying for the same time
  //    at the same moment take turns, so only one gets it.
  const held = await db.$transaction(async (tx) => {
    await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(4207)::text");
    const sameDay = await tx.booking.findMany({
      where: { day: r.day, ...takenWhere(now) },
      select: { day: true, start: true, length: true },
    });
    const clash = sameDay
      .map((b) => busyFor(b.day, b.start, b.length, hours.gap))
      .some((b) => r.time < b.end && r.time + session.length > b.start);
    if (clash) return null;

    const client = await tx.client.upsert({
      where: { email: r.contact.email },
      create: {
        name: r.contact.name,
        email: r.contact.email,
        phone: r.contact.phone,
        ...(stamped && {
          intake: stamped,
          intakeSignedAt: now,
        }),
      },
      update: {
        name: r.contact.name,
        phone: r.contact.phone,
        // Someone in Trash who books again is back.
        deletedAt: null,
        ...(stamped && {
          intake: stamped,
          intakeSignedAt: now,
        }),
      },
    });

    return tx.booking.create({
      data: {
        clientId: client.id,
        sessionId: session.id,
        day: r.day,
        start: r.time,
        length: session.length,
        location: r.location,
        status: "holding",
        holdUntil: new Date(now.getTime() + HOLD_MS),
        child: child ?? undefined,
        firstVisit: isFirst,
        price,
        discount: totals.off,
        discountCode: code?.code ?? null,
        discountCodeId: code?.id ?? null,
        environment,
        note: r.notes || null,
      },
    });
  });
  if (!held) return { ok: false, status: 409, taken: true, error: TAKEN_MESSAGE };

  // 2. Charge the card (nothing to charge at $0).
  let payment: { id: string; receiptUrl: string | null } | null = null;
  if (!free && access?.locationId) try {
    payment = await createPayment(access.environment, access.accessToken, {
      token: r.token,
      idempotencyKey: held.id,
      cents: amount * 100,
      locationId: access.locationId,
      referenceId: held.id,
      email: r.contact.email,
      note: `${amount >= price ? "Paid in full" : "Deposit"}: ${session.group}, ${session.name}. ${formatDay(r.day)} ${formatTime(r.time)}. ${r.contact.name}`,
    });
  } catch (error) {
    await db.booking.delete({ where: { id: held.id } }).catch(() => null);
    if (error instanceof SquareError && error.status >= 400 && error.status < 500) {
      console.warn(`[book] card declined: ${error.code}`);
      return { ok: false, status: 402, error: declineMessage(error.code) };
    }
    console.error("[book] payment failed", error);
    return {
      ok: false,
      status: 502,
      error:
        "We couldn't reach the payment service. Your card wasn't charged. Please try again in a minute.",
    };
  }

  // 3. Confirm it. The money has been taken, so if saving fails the
  //    details are logged in full to be put right by hand.
  try {
    await db.booking.update({
      where: { id: held.id },
      data: {
        status: "confirmed",
        holdUntil: null,
        paid: amount,
        squarePaymentId: payment?.id ?? null,
        receiptUrl: payment?.receiptUrl ?? null,
      },
    });
  } catch (error) {
    console.error(
      `[book] PAID BUT NOT CONFIRMED: booking ${held.id}, Square payment ${payment?.id ?? "none (free)"}, ${r.contact.email}`,
      error,
    );
  }

  // 4. The two emails. A failed email never undoes the booking. Returning
  //    clients without a form on file (or with an old one) get a link to
  //    fill it in; the receipt, and the form they just signed, go with
  //    the confirmation as PDFs.
  const client = await db.client
    .findUnique({
      where: { id: held.clientId },
      select: { intake: true, intakeSignedAt: true },
    })
    .catch(() => null);
  const form = client ? formState(client).state : "none";
  const needsForm = form !== "valid";
  const attachments = (
    await Promise.all([
      free ? null : receiptAttachment(held.id),
      stamped ? formAttachment(held.clientId) : null,
    ])
  ).filter((a) => a !== null);
  const data: BookingEmailData = {
    id: held.id,
    session,
    day: r.day,
    time: r.time,
    location: r.location,
    name: r.contact.name,
    email: r.contact.email,
    phone: r.contact.phone,
    child,
    firstVisit: isFirst,
    price,
    paid: amount,
    discount: code ? { code: code.code, amount: totals.off } : undefined,
    receiptUrl: payment?.receiptUrl ?? null,
    paymentId: payment?.id ?? "",
    testMode: !free && environment === "sandbox",
    intake,
    notes: r.notes,
    origin,
    formLink: needsForm
      ? { url: `${origin}${formPath(held.clientId, held.id)}`, state: form }
      : undefined,
    attached: attachments.map((a) => a.filename),
    venue: await getVenue(),
  };
  const alertTo = process.env.BOOKING_ALERT_TO?.trim();
  if (!alertTo) {
    console.warn("[email] BOOKING_ALERT_TO isn't set, so no booking alert was sent.");
  }
  const [emailed] = await Promise.all([
    sendEmail({ ...clientEmail(data), attachments }),
    alertTo ? sendEmail(ownerEmail(data, alertTo)) : false,
  ]);
  if (emailed) {
    await db.booking
      .update({ where: { id: held.id }, data: { emailedAt: new Date() } })
      .catch(() => null);
  }

  return {
    ok: true,
    id: held.id,
    paid: amount,
    receiptUrl: payment?.receiptUrl ?? null,
    testMode: data.testMode,
    emailed,
    needsForm,
  };
}

/* ---------- The admin ---------- */

export const asChild = (v: Prisma.JsonValue | null) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as { name?: string; dob?: string })
    : null;

/** A child's name and date of birth as the admin sent them. No name: not
 *  for a child. The date is YYYY-MM-DD, or empty when Dionna doesn't have
 *  it yet ("bad-dob" when it isn't a date, or is in the future). */
export function readChild(
  v: unknown,
): { name: string; dob: string } | "bad-dob" | null {
  if (!v || typeof v !== "object") return null;
  const c = v as Record<string, unknown>;
  const name = pick(c.name, 120).replace(/\s+/g, " ");
  if (!name) return null;
  const dob = pick(c.dob, 10);
  if (dob && (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || dob > todayAZ(new Date()))) {
    return "bad-dob";
  }
  return { name, dob };
}

/** The most a single booking can be priced at, in dollars: a guard
 *  against a slip of the finger, far above any session. */
export const MAX_PRICE = 5000;

const STATUSES: BookingStatus[] = ["confirmed", "completed", "cancelled", "no-show"];
const PAY_METHODS: PayMethod[] = ["Card", "Cash", "Zelle", "HSA/FSA"];

/** The saved online bookings and their clients, shaped like the admin's
 *  own data so every page shows them. Health details are left out unless
 *  the person signed in may see them. */
export async function adminBookings(canSeeHealth: boolean) {
  // In Trash more than 30 days: gone for good first.
  await purgeTrash();
  const [rows, people] = await Promise.all([
    db.booking.findMany({
      where: { status: { in: STATUSES } },
      include: {
        payLinks: {
          where: { status: "open" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: [{ day: "asc" }, { start: "asc" }],
    }),
    // Everyone with a booking, and clients added by hand with none yet
    // (not people whose payment didn't go through).
    db.client.findMany({
      where: {
        OR: [
          { bookings: { some: { status: { in: STATUSES } } } },
          { bookings: { none: {} } },
        ],
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Ones in Trash are listed apart, for Trash (and Payments) only.
  const bookings: AdminBooking[] = [];
  const deleted: AdminBooking[] = [];
  for (const row of rows) {
    if (!sessionById(row.sessionId)) continue;
    (row.deletedAt ? deleted : bookings).push(
      toAdminBooking(row, row.payLinks[0]),
    );
  }
  const clients: Client[] = [];
  const deletedClients: Client[] = [];
  for (const c of people) {
    (c.deletedAt ? deletedClients : clients).push(
      toAdminClient(c, canSeeHealth),
    );
  }
  return { bookings, deleted, clients, deletedClients };
}

/** A saved client as the admin shows them. Health details only for the
 *  owner. */
export function toAdminClient(
  c: Prisma.ClientGetPayload<object>,
  canSeeHealth: boolean,
): Client {
  const intake = canSeeHealth ? asStoredIntake(c.intake) : null;
  const form = formState(c);
  const signed = form.signedAt ? todayAZ(form.signedAt) : undefined;
  return {
    id: c.id,
    name: c.name,
    email: c.email ?? "",
    phone: c.phone,
    since: todayAZ(c.createdAt),
    dob: intake?.dob || undefined,
    occupation: intake?.occupation || undefined,
    goals: intake?.goals ?? [],
    conditions: intake?.conditions ?? [],
    alsoListed: intake
      ? [
          ...(intake.otherCondition ? [intake.otherCondition] : []),
          ...(intake.diagnoses ?? []),
          ...(intake.otherDiagnosis ? [intake.otherDiagnosis] : []),
        ]
      : [],
    emergency: intake?.emName
      ? {
          name: intake.emName,
          phone: intake.emPhone,
          relation: intake.emRelation || undefined,
        }
      : undefined,
    photoRelease: intake?.photo ? intake.photo === "yes" : undefined,
    intakeSignedOn: form.state === "valid" ? signed : undefined,
    form: {
      state: form.state,
      signedOn: signed,
      paper: form.paper || undefined,
      link: formPath(c.id),
    },
    medications: intake?.medications?.trim() || undefined,
    allergies: intake?.allergies?.trim() || undefined,
    notes: (canSeeHealth && c.notes?.trim()) || undefined,
    priorFirstSession: c.priorFirstSession || undefined,
    deletedAt: c.deletedAt?.toISOString(),
    online: true,
  };
}

/** Adds a client Dionna already sees, before they book anything. With an
 *  email that's already saved, that client is returned as they are. */
export async function addAdminClient(
  v: unknown,
  canSeeHealth: boolean,
): Promise<{ ok: true; client: Client } | { ok: false; error: string }> {
  const b = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const name = pick(b.name, 120);
  const phone = pick(b.phone, 40);
  const email = pick(b.email, 200).toLowerCase();
  if (name.length < 2) return { ok: false, error: "Please add their name." };
  if (digits(phone).length < 10) {
    return { ok: false, error: "Please add a 10-digit phone number." };
  }
  if (email && !isEmail(email)) {
    return { ok: false, error: "That email doesn't look right." };
  }
  const found = email ? await db.client.findUnique({ where: { email } }) : null;
  const client = found
    ? // Someone in Trash comes back.
      found.deletedAt
      ? await db.client.update({
          where: { id: found.id },
          data: { deletedAt: null },
        })
      : found
    : await db.client.create({ data: { name, phone, email: email || null } });
  return { ok: true, client: toAdminClient(client, canSeeHealth) };
}

const asPayMethod = (v: string | null) =>
  PAY_METHODS.includes(v as PayMethod) ? (v as PayMethod) : undefined;

/** Dionna's saved notes, skipping anything that isn't one. */
function asNotes(v: unknown): Note[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((n) =>
    n &&
    typeof n === "object" &&
    typeof (n as Note).on === "string" &&
    typeof (n as Note).text === "string"
      ? [{ on: (n as Note).on, text: (n as Note).text }]
      : [],
  );
}

/** A saved booking as the admin shows it, with its open payment link
 *  if there is one. */
export function toAdminBooking(
  row: BookingRow,
  link?: PaymentLink | null,
): AdminBooking {
  const child = asChild(row.child);
  const balanceMethod = asPayMethod(row.balanceMethod);
  return {
    id: row.id,
    clientId: row.clientId,
    sessionId: row.sessionId as SessionId,
    day: row.day,
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : undefined,
    start: row.start,
    location: row.location === "zoom" ? "zoom" : "studio",
    status: row.status as BookingStatus,
    bookedOn: todayAZ(row.createdAt),
    bookedAt: row.createdAt.toISOString(),
    firstVisit: row.firstVisit,
    source: isAdminAdded(row.environment) ? "Added by Dionna" : "Online",
    // The session's price for this booking: 0 for no charge.
    price: row.price,
    discount:
      row.discount > 0 && row.discountCode
        ? { code: row.discountCode, amount: row.discount }
        : undefined,
    depositPaid: row.paid,
    depositMethod: asPayMethod(row.payMethod),
    depositLinkSent: Boolean(link && link.kind !== "balance") || undefined,
    payLink: link
      ? {
          path: `/pay/${link.token}`,
          amount: link.amount,
          kind: link.kind as "deposit" | "full" | "balance",
          emailed: Boolean(link.emailedAt),
          on: todayAZ(link.createdAt),
        }
      : undefined,
    balanceOnline: Boolean(row.balanceSquareId) || undefined,
    refund:
      row.refunded > 0 && row.refundedAt
        ? { amount: row.refunded, on: todayAZ(row.refundedAt) }
        : undefined,
    balance:
      balanceMethod && row.balancePaidAt
        ? { method: balanceMethod, on: todayAZ(row.balancePaidAt) }
        : undefined,
    flagsReviewed: row.flagsReviewed || undefined,
    clientNote: row.note ?? undefined,
    notes: [
      ...(row.adminNote
        ? [{ on: todayAZ(row.createdAt), text: row.adminNote }]
        : []),
      ...asNotes(row.notes),
    ],
    cancelledOn:
      row.status === "cancelled" && row.cancelledAt
        ? todayAZ(row.cancelledAt)
        : undefined,
    online: true,
    testMode: isTestEnv(row.environment),
    // Added in the admin, the date of birth may be missing.
    child: child?.name ? { name: child.name, dob: child.dob ?? "" } : undefined,
    receiptUrl: row.receiptUrl ?? undefined,
    receiptPath: receiptPath(row.id),
    sent: {
      confirmation: row.emailedAt ? todayAZ(row.emailedAt) : undefined,
      soon: row.remindSoonAt ? todayAZ(row.remindSoonAt) : undefined,
      tomorrow: row.remindTomorrowAt
        ? todayAZ(row.remindTomorrowAt)
        : undefined,
      thankYou: row.thankYouAt ? todayAZ(row.thankYouAt) : undefined,
    },
  };
}

/* ---------- Bookings added in the admin ---------- */

export type AdminBookingInput = {
  /** A saved client's id, or null for a new client. */
  clientId: string | null;
  newClient: {
    name: string;
    email: string;
    phone: string;
    hadFirst: boolean;
  } | null;
  /** A price for this one booking in place of the session's own, in
   *  whole dollars (NaN when what was typed isn't one). Null: the usual
   *  price. Not used with No charge, and a discount code isn't applied
   *  on top of it. */
  price: number | null;
  /** Who the session is for, when it's a child ("bad-dob": the date of
   *  birth isn't a date). The client is the parent. */
  child: { name: string; dob: string } | "bad-dob" | null;
  sessionId: SessionId;
  location: "studio" | "zoom";
  day: string;
  time: number;
  /** "paid": taken in person (with how) · "none": all due at the visit ·
   *  "link": a link sent for the client to pay · "card": a card Dionna
   *  types in now. */
  deposit: "paid" | "none" | "link" | "card";
  /** For "link" and "card": the deposit, or the whole price. */
  payKind: "deposit" | "full";
  /** For "card": Square's one-time token for the card. */
  cardToken: string;
  payMethod: PayMethod | null;
  note: string;
  /** Email the client their confirmation. */
  notify: boolean;
  /** No charge (family, a favor): the price is $0, nothing is due. */
  noCharge: boolean;
  /** A discount code (admin-only codes work here too). */
  code: string;
};

/** Tidies what the admin sent, without trusting any of it. */
export function readAdminBooking(body: unknown): AdminBookingInput | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const n =
    b.newClient && typeof b.newClient === "object"
      ? (b.newClient as Record<string, unknown>)
      : null;
  return {
    clientId: pick(b.clientId, 60) || null,
    newClient: n
      ? {
          name: pick(n.name, 120),
          email: pick(n.email, 200).toLowerCase(),
          phone: pick(n.phone, 40),
          hadFirst: n.hadFirst === true,
        }
      : null,
    price:
      b.price === null || b.price === undefined
        ? null
        : typeof b.price === "number" && Number.isInteger(b.price)
          ? b.price
          : NaN,
    child: readChild(b.child),
    sessionId: pick(b.sessionId, 40) as SessionId,
    location: b.location === "zoom" ? "zoom" : "studio",
    day: pick(b.day, 10),
    time: typeof b.time === "number" ? b.time : NaN,
    deposit:
      b.deposit === "paid" || b.deposit === "link" || b.deposit === "card"
        ? b.deposit
        : "none",
    payKind: b.payKind === "full" ? "full" : "deposit",
    cardToken: pick(b.cardToken, 2000),
    payMethod: PAY_METHODS.includes(b.payMethod as PayMethod)
      ? (b.payMethod as PayMethod)
      : null,
    note: pick(b.note, 2000),
    notify: b.notify !== false,
    noCharge: b.noCharge === true,
    code: pick(b.code, 40),
  };
}

export type AdminBookResult =
  | { ok: true; booking: AdminBooking; client: Client; emailed: boolean }
  | { ok: false; status: number; error: string };

/** Saves a booking Dionna takes by text, phone or in person. It holds the
 *  time like an online booking (the website won't offer it), and can
 *  email the client the same confirmation. No card is charged here. */
export async function addAdminBooking(
  r: AdminBookingInput,
  origin: string,
): Promise<AdminBookResult> {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const bad = (error: string, status = 400) =>
    ({ ok: false, status, error }) as const;

  const session = sessionById(r.sessionId);
  if (!session) return bad("Please choose a session.");
  const location = session.zoom && r.location === "zoom" ? "zoom" : "studio";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.day) || r.day < todayAZ(new Date())) {
    return bad("Please choose a date from today on.");
  }
  if (
    !Number.isInteger(r.time) ||
    r.time < 0 ||
    r.time + session.length > 24 * 60
  ) {
    return bad("Please choose a time.");
  }
  // No charge: nothing to pay, now or at the visit.
  if (r.noCharge) r = { ...r, deposit: "none" };
  if (r.deposit === "paid" && !r.payMethod) {
    return bad("Please say how the deposit was paid.");
  }
  if (r.deposit === "card" && !r.cardToken) {
    return bad("Please enter the card details.");
  }
  if (r.child === "bad-dob") {
    return bad("The child's date of birth doesn't look right.");
  }
  const child = r.child;

  const n = r.clientId ? null : r.newClient;
  if (!r.clientId) {
    if (!n || n.name.length < 2) return bad("Please add the client's name.");
    if (digits(n.phone).length < 10)
      return bad("Please add a 10-digit phone number.");
    if (n.email && !isEmail(n.email))
      return bad("That email doesn't look right.");
  }

  // A price Dionna set for this booking (not with No charge). The same as
  // the usual price is just the usual price.
  let custom = r.noCharge ? null : r.price;
  if (custom !== null) {
    if (!Number.isInteger(custom) || custom < 1 || custom > MAX_PRICE) {
      return bad(
        "Please enter the price in whole dollars. For a free session, turn on No charge.",
      );
    }
    if (custom === session.price) custom = null;
  }

  // A discount code (not with No charge or a price of her own): off the
  // price, the deposit the same unless the new price is lower.
  let code: DiscountCode | null = null;
  if (r.code && !r.noCharge && custom === null) {
    const email = r.clientId
      ? ((
          await db.client.findUnique({
            where: { id: r.clientId },
            select: { email: true },
          })
        )?.email ?? undefined)
      : n?.email || undefined;
    const found = await findUsable(
      r.code,
      { kind: "session", sessionId: session.id, day: r.day },
      { email, admin: true },
    );
    if (!found.ok) return bad(found.error);
    code = found.row;
  }
  // With her own price the deposit follows the same rule as with a code:
  // the usual deposit, unless the price is lower than it.
  const totals = sessionTotals(
    custom ?? session.price,
    session.deposit,
    location === "zoom" && ZOOM_PAID_IN_FULL,
    code ? ruleOf(code) : null,
  );
  // Nothing left to pay with the code: nothing to take now either.
  if (code && totals.price === 0) r = { ...r, deposit: "none" };
  const amount =
    code || custom !== null ? totals.today : dueToday(session, location);
  const paid = r.deposit === "paid" ? amount : 0;
  const now = new Date();

  const saved = await db.$transaction(async (tx) => {
    // The same lock as online booking, so the two can't take one time.
    await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(4207)::text");
    const sameDay = await tx.booking.findMany({
      where: { day: r.day, ...takenWhere(now) },
      select: { day: true, start: true, length: true },
    });
    const clash = sameDay
      .map((b) => busyFor(b.day, b.start, b.length, business().hours.gap))
      .some((b) => r.time < b.end && r.time + session.length > b.start);
    if (clash) return "taken" as const;

    let client;
    if (r.clientId) {
      client = await tx.client.findUnique({ where: { id: r.clientId } });
      if (!client) return "no-client" as const;
      if (client.deletedAt) {
        client = await tx.client.update({
          where: { id: client.id },
          data: { deletedAt: null },
        });
      }
    } else if (n!.email) {
      client = await tx.client.upsert({
        where: { email: n!.email },
        create: {
          name: n!.name,
          email: n!.email,
          phone: n!.phone,
          priorFirstSession: n!.hadFirst,
        },
        // Someone already saved under this email keeps their name and
        // mobile: a child's name typed with a parent's email must not
        // rename the parent on every booking they have.
        update: {
          deletedAt: null,
          ...(n!.hadFirst ? { priorFirstSession: true } : {}),
        },
      });
    } else {
      client = await tx.client.create({
        data: {
          name: n!.name,
          email: null,
          phone: n!.phone,
          priorFirstSession: n!.hadFirst,
        },
      });
    }

    // A first visit unless the session is for returning clients, they
    // said they've had one, or this client has been before.
    const before = await tx.booking.count({
      where: { clientId: client.id, status: { in: TAKEN }, deletedAt: null },
    });
    const firstVisit =
      !session.returningOnly &&
      !(n?.hadFirst ?? false) &&
      !client.priorFirstSession &&
      before === 0 &&
      !client.intakeSignedAt;

    const booking = await tx.booking.create({
      data: {
        clientId: client.id,
        sessionId: session.id,
        day: r.day,
        start: r.time,
        length: session.length,
        location,
        status: "confirmed",
        firstVisit,
        price: r.noCharge ? 0 : totals.price,
        discount: totals.off,
        discountCode: code?.code ?? null,
        discountCodeId: code?.id ?? null,
        paid,
        payMethod: paid > 0 ? r.payMethod : null,
        environment: "admin",
        adminNote: r.note || null,
        child: child ?? undefined,
      },
    });
    return { booking, client, firstVisit };
  });

  if (saved === "taken") {
    return bad(
      "Something else is booked at that time. Please choose another.",
      409,
    );
  }
  if (saved === "no-client") return bad("That client couldn't be found.", 404);

  const { booking, client, firstVisit } = saved;
  // Loaded here, not at the top: payments.ts uses this file too.
  const { adminView, chargeBooking, createPayLink, sendPaymentEmail } =
    await import("@/lib/payments");

  let paidNow = paid;
  let receiptUrl: string | null = null;
  let payLink: BookingEmailData["payLink"];
  if (r.deposit === "card") {
    const charged = await chargeBooking({
      bookingId: booking.id,
      kind: r.payKind,
      token: r.cardToken,
      origin,
      notify: false,
    });
    if (!charged.ok) {
      // Nothing was taken, so nothing is kept: the booking goes, and so
      // does a client made just now for it.
      await db.booking.delete({ where: { id: booking.id } }).catch(() => null);
      if (!r.clientId && client.createdAt >= now) {
        const others = await db.booking.count({
          where: { clientId: client.id },
        });
        if (others === 0) {
          await db.client
            .delete({ where: { id: client.id } })
            .catch(() => null);
        }
      }
      return bad(charged.error, charged.status);
    }
    paidNow = charged.amount;
    receiptUrl = charged.receiptUrl;
  } else if (r.deposit === "link") {
    const made = await createPayLink(booking.id, r.payKind, {
      email: false,
      origin,
    });
    if (made.ok) {
      payLink = {
        url: made.url,
        amount: made.amount,
        label: r.payKind === "full" ? "session" : "deposit",
      };
    }
  }
  const final = await db.booking.findUniqueOrThrow({
    where: { id: booking.id },
  });

  // The confirmation carries the receipt (when something's paid) and, if
  // their form isn't on file, a link to fill it in. With the
  // confirmation switched off, a payment still gets its receipt.
  let emailed = false;
  if (r.notify && client.email) {
    const form = formState(client).state;
    const receipt = paidNow > 0 ? await receiptAttachment(booking.id) : null;
    const data: BookingEmailData = {
      id: booking.id,
      session,
      day: r.day,
      time: r.time,
      location,
      name: client.name,
      email: client.email,
      phone: client.phone,
      child,
      firstVisit,
      price: final.price,
      paid: paidNow,
      discount: code ? { code: code.code, amount: totals.off } : undefined,
      receiptUrl,
      paymentId: final.squarePaymentId ?? "",
      testMode: isTestEnv(final.environment),
      intake: null,
      notes: "",
      origin,
      payLink,
      formLink:
        form === "valid"
          ? undefined
          : { url: `${origin}${formPath(client.id, booking.id)}`, state: form },
      attached: receipt ? [receipt.filename] : undefined,
      venue: await getVenue(),
    };
    emailed = await sendEmail({
      ...clientEmail(data),
      attachments: receipt ? [receipt] : undefined,
    });
    if (emailed) {
      await db.booking
        .update({ where: { id: booking.id }, data: { emailedAt: new Date() } })
        .catch(() => null);
      if (payLink) {
        await db.paymentLink
          .updateMany({
            where: { bookingId: booking.id, status: "open" },
            data: { emailedTo: client.email, emailedAt: new Date() },
          })
          .catch(() => null);
      }
    }
  } else if (paidNow > 0 && client.email) {
    emailed = await sendPaymentEmail(final, client, origin, {
      amount: paidNow,
      kind: paidNow >= final.price ? "full" : "deposit",
      method: r.deposit === "card" ? "Card" : (final.payMethod ?? "In person"),
      squareReceipt: receiptUrl,
    });
  }

  return {
    ok: true,
    emailed,
    client: {
      id: client.id,
      name: client.name,
      email: client.email ?? "",
      phone: client.phone,
      since: todayAZ(client.createdAt),
      goals: [],
      conditions: [],
      alsoListed: [],
      priorFirstSession: n?.hadFirst || undefined,
      online: true,
      ...(() => {
        const form = formState(client);
        const signedOn = form.signedAt ? todayAZ(form.signedAt) : undefined;
        return {
          intakeSignedOn: form.state === "valid" ? signedOn : undefined,
          form: {
            state: form.state,
            signedOn,
            paper: form.paper || undefined,
            link: formPath(client.id),
          },
        };
      })(),
    },
    booking: await adminView(final),
  };
}
