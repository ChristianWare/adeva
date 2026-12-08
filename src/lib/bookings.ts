import "server-only";
import type { Prisma } from "@prisma/client";
import type { AdminBooking, BookingStatus, Client } from "@/lib/admin/data";
import { sessionById, type SessionId } from "@/lib/bookingConfig";
import {
  checkRequest,
  dueToday,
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
import { db } from "@/lib/db";
import { clientEmail, ownerEmail, type BookingEmailData } from "@/lib/email/booking";
import { sendEmail } from "@/lib/email/send";
import { createPayment, declineMessage } from "@/lib/square/api";
import { getSquareAccess } from "@/lib/square/connection";
import { SquareError } from "@/lib/square/http";

/** Online bookings: what's taken, booking and paying in one step, and the
 *  saved bookings as the admin shows them. */

/** How long a time is held while the card is being charged. */
const HOLD_MS = 5 * 60_000;

/** Statuses that keep a time taken. Cancelled ones free it again. */
const TAKEN = ["confirmed", "completed", "no-show"];

const takenWhere = (now: Date): Prisma.BookingWhereInput => ({
  OR: [
    { status: { in: TAKEN } },
    { status: "holding", holdUntil: { gt: now } },
  ],
});

/** Everything booked between two days (YYYY-MM-DD), buffer included. No
 *  names or details: this goes to the public booking page. */
export async function busyBetween(from: string, to: string): Promise<Busy[]> {
  const rows = await db.booking.findMany({
    where: { day: { gte: from, lte: to }, ...takenWhere(new Date()) },
    select: { day: true, start: true, length: true },
  });
  return rows.map((r) => busyFor(r.day, r.start, r.length));
}

export type BookResult =
  | {
      ok: true;
      id: string;
      paid: number;
      receiptUrl: string | null;
      testMode: boolean;
      emailed: boolean;
    }
  | { ok: false; status: number; error: string; taken?: boolean };

const pick = (s: unknown, max = 300) =>
  typeof s === "string" ? s.trim().slice(0, max) : "";

/** Tidies what the browser sent into a request, without trusting any of
 *  it. Missing or odd fields become empty, and checkRequest decides. */
export function readRequest(body: unknown): BookingRequest | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const obj = (v: unknown) =>
    v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  const list = (v: unknown) =>
    Array.isArray(v) ? v.map((x) => pick(x, 200)).filter(Boolean).slice(0, 20) : [];

  const contact = obj(b.contact);
  const child = obj(b.child);
  const intake = obj(b.intake);
  return {
    token: pick(b.token, 2000),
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
    intake: intake
      ? {
          dob: pick(intake.dob, 10),
          address: pick(intake.address, 300),
          occupation: pick(intake.occupation, 120),
          goals: list(intake.goals),
          conditions: list(intake.conditions),
          otherCondition: pick(intake.otherCondition, 300),
          diagnoses: list(intake.diagnoses),
          otherDiagnosis: pick(intake.otherDiagnosis, 300),
          emName: pick(intake.emName, 120),
          emPhone: pick(intake.emPhone, 40),
          waiver: intake.waiver === true,
          photo:
            intake.photo === "yes" || intake.photo === "no" ? intake.photo : "",
          signature: pick(intake.signature, 120),
        }
      : null,
    notes: pick(b.notes, 2000),
    agree: b.agree === true,
  };
}

const TAKEN_MESSAGE =
  "Someone just booked that time. Please pick another, and your card won't be charged.";

/** Holds the time, charges the card, then confirms the booking and sends
 *  both emails. If the charge fails, the hold is let go. */
export async function bookAndPay(
  r: BookingRequest,
  origin: string,
): Promise<BookResult> {
  const checked = checkRequest(r);
  if (!checked.ok) return { ok: false, status: 400, error: checked.error };
  const { session, forChild, isFirst } = checked;
  if (!r.token) {
    return { ok: false, status: 400, error: "Please enter your card details." };
  }
  if (!isOfferedTime(r.day, r.time, session.length)) {
    return {
      ok: false,
      status: 409,
      taken: true,
      error: "That time can't be booked any more. Please pick another.",
    };
  }

  const access = await getSquareAccess();
  if (!access?.locationId) {
    return {
      ok: false,
      status: 503,
      error: `Online payments aren't set up right now. Please text Dionna to book.`,
    };
  }

  const price = session.price;
  const amount = dueToday(session, r.location);
  const child = forChild && r.child ? { name: r.child.name, dob: r.child.dob } : null;
  const intake: IntakeForm | null = isFirst ? r.intake : null;
  const now = new Date();

  // 1. Hold the time. The lock makes two people paying for the same time
  //    at the same moment take turns, so only one gets it.
  const held = await db.$transaction(async (tx) => {
    await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(4207)::text");
    const sameDay = await tx.booking.findMany({
      where: { day: r.day, ...takenWhere(now) },
      select: { day: true, start: true, length: true },
    });
    const clash = sameDay
      .map((b) => busyFor(b.day, b.start, b.length))
      .some((b) => r.time < b.end && r.time + session.length > b.start);
    if (clash) return null;

    const client = await tx.client.upsert({
      where: { email: r.contact.email },
      create: {
        name: r.contact.name,
        email: r.contact.email,
        phone: r.contact.phone,
        ...(intake && {
          intake: { ...intake, signedAt: now.toISOString() },
          intakeSignedAt: now,
        }),
      },
      update: {
        name: r.contact.name,
        phone: r.contact.phone,
        ...(intake && {
          intake: { ...intake, signedAt: now.toISOString() },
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
        environment: access.environment,
        note: r.notes || null,
      },
    });
  });
  if (!held) return { ok: false, status: 409, taken: true, error: TAKEN_MESSAGE };

  // 2. Charge the card.
  let payment;
  try {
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
        squarePaymentId: payment.id,
        receiptUrl: payment.receiptUrl,
      },
    });
  } catch (error) {
    console.error(
      `[book] PAID BUT NOT CONFIRMED: booking ${held.id}, Square payment ${payment.id}, ${r.contact.email}`,
      error,
    );
  }

  // 4. The two emails. A failed email never undoes the booking.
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
    receiptUrl: payment.receiptUrl,
    paymentId: payment.id,
    testMode: access.environment === "sandbox",
    intake,
    notes: r.notes,
    origin,
  };
  const alertTo = process.env.BOOKING_ALERT_TO?.trim();
  if (!alertTo) {
    console.warn("[email] BOOKING_ALERT_TO isn't set, so no booking alert was sent.");
  }
  const [emailed] = await Promise.all([
    sendEmail(clientEmail(data)),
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
    receiptUrl: payment.receiptUrl,
    testMode: data.testMode,
    emailed,
  };
}

/* ---------- The admin ---------- */

type StoredIntake = IntakeForm & { signedAt?: string };

const asIntake = (v: Prisma.JsonValue | null): StoredIntake | null =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as unknown as StoredIntake)
    : null;

const asChild = (v: Prisma.JsonValue | null) =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as { name?: string; dob?: string })
    : null;

const STATUSES: BookingStatus[] = ["confirmed", "completed", "cancelled", "no-show"];

/** The saved online bookings and their clients, shaped like the admin's
 *  own data so every page shows them. Health details are left out unless
 *  the person signed in may see them. */
export async function adminBookings(canSeeHealth: boolean) {
  const rows = await db.booking.findMany({
    where: { status: { in: STATUSES } },
    include: { client: true },
    orderBy: [{ day: "asc" }, { start: "asc" }],
  });

  const clients = new Map<string, Client>();
  const bookings: AdminBooking[] = [];
  for (const row of rows) {
    const session = sessionById(row.sessionId);
    if (!session) continue;
    const c = row.client;
    const child = asChild(row.child);

    if (!clients.has(c.id)) {
      const intake = canSeeHealth ? asIntake(c.intake) : null;
      const signed = c.intakeSignedAt ? todayAZ(c.intakeSignedAt) : undefined;
      clients.set(c.id, {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        since: todayAZ(c.createdAt),
        dob: intake?.dob || undefined,
        occupation: intake?.occupation || undefined,
        goals: intake?.goals ?? [],
        conditions: intake?.conditions ?? [],
        alsoListed: intake
          ? [
              ...(intake.otherCondition ? [intake.otherCondition] : []),
              ...intake.diagnoses,
              ...(intake.otherDiagnosis ? [intake.otherDiagnosis] : []),
            ]
          : [],
        emergency: intake?.emName
          ? { name: intake.emName, phone: intake.emPhone }
          : undefined,
        photoRelease: intake ? intake.photo === "yes" : undefined,
        intakeSignedOn: signed,
        online: true,
      });
    }

    bookings.push({
      id: row.id,
      clientId: c.id,
      sessionId: session.id,
      day: row.day,
      start: row.start,
      location: row.location === "zoom" ? "zoom" : "studio",
      status: row.status as BookingStatus,
      bookedOn: todayAZ(row.createdAt),
      source: "Online",
      depositPaid: row.paid,
      clientNote: row.note ?? undefined,
      notes: [],
      online: true,
      testMode: row.environment === "sandbox",
      child: child?.name && child.dob ? { name: child.name, dob: child.dob } : undefined,
      receiptUrl: row.receiptUrl ?? undefined,
    });
  }

  return { bookings, clients: [...clients.values()] };
}
