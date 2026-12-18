import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import type { Booking, Client } from "@prisma/client";
import {
  isAdminAdded,
  isTestEnv,
  sessionById,
  ZOOM_PAID_IN_FULL,
} from "@/lib/bookingConfig";
import { formatDay, formatTime, startsAt } from "@/lib/bookingTimes";
import { asChild, toAdminBooking } from "@/lib/bookings";
import { db } from "@/lib/db";
import type { ChangeEmailData } from "@/lib/email/changes";
import {
  ownerPaymentEmail,
  payLinkEmail,
  paymentEmail,
  type PaymentDone,
} from "@/lib/email/payments";
import { sendEmail } from "@/lib/email/send";
import { receiptAttachment } from "@/lib/pdf/render";
import { receiptPath } from "@/lib/receiptKey";
import { createPayment, declineMessage, refundPayment } from "@/lib/square/api";
import { getSquareAccess } from "@/lib/square/connection";
import { SquareError } from "@/lib/square/http";
import { primeSite } from "@/lib/siteSettings";

/** Taking money for a booking after it's made: by a link the client
 *  pays (lib/payments + /pay/<token>), or by a card Dionna types in.
 *  And giving it back: refunds when a booking paid in full is cancelled.
 *
 *  A booking is paid in up to two parts: what was paid first (the
 *  deposit, or all of it) and the balance. */

export type PayKind = "deposit" | "full" | "balance";

export const KIND_LABEL: Record<PayKind, string> = {
  deposit: "deposit",
  full: "full payment",
  balance: "balance",
};

const zoomFull = (b: Booking) => b.location === "zoom" && ZOOM_PAID_IN_FULL;

/** What a kind of payment would charge right now, or null when it
 *  doesn't apply (already paid, cancelled, or the wrong kind). */
export function amountFor(b: Booking, kind: PayKind): number | null {
  if (b.status === "cancelled" || b.status === "no-show") return null;
  if (b.status === "holding" || b.balancePaidAt) return null;
  const s = sessionById(b.sessionId);
  if (!s) return null;
  if (kind === "full") return b.paid === 0 ? b.price : null;
  if (kind === "deposit") {
    return b.paid === 0 && !zoomFull(b) && s.deposit < b.price
      ? s.deposit
      : null;
  }
  return b.paid > 0 && b.paid < b.price ? b.price - b.paid : null;
}

/** The kinds that apply to a booking now: [] when nothing's owed. */
export function kindsFor(b: Booking): PayKind[] {
  return (["deposit", "full", "balance"] as const).filter(
    (k) => amountFor(b, k) !== null,
  );
}

const emailData = (
  b: Booking,
  c: Client,
  origin: string,
): ChangeEmailData | null => {
  const session = sessionById(b.sessionId);
  if (!session || !c.email) return null;
  const child = asChild(b.child);
  return {
    session,
    day: b.day,
    time: b.start,
    location: b.location === "zoom" ? "zoom" : "studio",
    name: c.name,
    email: c.email,
    child: child?.name ? { name: child.name } : null,
    price: b.price,
    paid: b.paid,
    testMode: isTestEnv(b.environment),
    origin,
    message: "",
    receipt: `${origin}${receiptPath(b.id)}`,
  };
};

/** Sends the client their thank-you for a payment, with the receipt as a
 *  PDF. False when they have no email or it couldn't be sent. */
export async function sendPaymentEmail(
  b: Booking,
  c: Client,
  origin: string,
  pay: Omit<PaymentDone, "after" | "attached">,
) {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const data = emailData(b, c, origin);
  if (!data) return false;
  const receipt = await receiptAttachment(b.id);
  return sendEmail({
    ...paymentEmail(data, {
      ...pay,
      after: startsAt(b.day, b.start) <= Date.now(),
      attached: receipt ? [receipt.filename] : [],
    }),
    attachments: receipt ? [receipt] : undefined,
  });
}

/* ---------- Links ---------- */

export const payPath = (token: string) => `/pay/${token}`;

/** Makes a link for this kind of payment and, with `email`, sends it to
 *  the client. An open link for the same payment is reused (so emailing
 *  it doesn't break one already texted); any other open link for the
 *  booking stops working. */
export async function createPayLink(
  bookingId: string,
  kind: PayKind,
  opts: { email: boolean; origin: string; message?: string },
) {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const row = await db.booking.findUnique({
    where: { id: bookingId },
    include: { client: true },
  });
  if (!row || row.deletedAt)
    return {
      ok: false as const,
      status: 404,
      error: "That booking couldn't be found.",
    };
  const amount = amountFor(row, kind);
  if (amount === null) {
    return {
      ok: false as const,
      status: 409,
      error: "Nothing of that kind is left to pay on this booking.",
    };
  }

  const same = await db.paymentLink.findFirst({
    where: { bookingId, status: "open", kind, amount },
    orderBy: { createdAt: "desc" },
  });
  await db.paymentLink.updateMany({
    where: { bookingId, status: "open", ...(same && { id: { not: same.id } }) },
    data: { status: "void" },
  });
  const link =
    same ??
    (await db.paymentLink.create({
      data: {
        bookingId,
        kind,
        amount,
        token: randomBytes(18).toString("base64url"),
      },
    }));
  const url = `${opts.origin}${payPath(link.token)}`;

  let emailed = false;
  const data = emailData(row, row.client, opts.origin);
  if (opts.email && data) {
    emailed = await sendEmail(
      payLinkEmail(
        { ...data, message: opts.message ?? "" },
        { url, amount, kind },
      ),
    );
    if (emailed) {
      await db.paymentLink.update({
        where: { id: link.id },
        data: { emailedTo: data.email, emailedAt: new Date() },
      });
    }
  }
  const updated = await db.booking.findUniqueOrThrow({
    where: { id: bookingId },
  });
  return {
    ok: true as const,
    url,
    amount,
    emailed,
    booking: await adminView(updated),
  };
}

/** No more paying by link, once a booking is cancelled. */
export function voidLinks(bookingId: string) {
  return db.paymentLink.updateMany({
    where: { bookingId, status: "open" },
    data: { status: "void" },
  });
}

/** The booking as the admin shows it, with its open link. */
export async function adminView(b: Booking) {
  const link = await db.paymentLink.findFirst({
    where: { bookingId: b.id, status: "open" },
    orderBy: { createdAt: "desc" },
  });
  return toAdminBooking(b, link);
}

/* ---------- Charging a card ---------- */

export type ChargeResult =
  | {
      ok: true;
      booking: Awaited<ReturnType<typeof adminView>>;
      amount: number;
      receiptUrl: string | null;
      emailed: boolean;
    }
  | { ok: false; status: number; error: string };

/** Charges a card token for a booking and records the payment: by the
 *  client from a link (`linkId`), or by Dionna typing the card in. */
export async function chargeBooking(p: {
  bookingId: string;
  kind: PayKind;
  token: string;
  origin: string;
  /** The link being paid, when the client pays one. */
  linkId?: string;
  /** Email the client their thank-you and receipt. Only off while a
   *  booking is being added: its confirmation carries the receipt. */
  notify: boolean;
}): Promise<ChargeResult> {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const bad = (error: string, status = 409) =>
    ({ ok: false, status, error }) as const;

  const access = await getSquareAccess();
  if (!access?.locationId) {
    return bad(
      "Card payments aren't set up right now. Please text Dionna.",
      503,
    );
  }
  const row = await db.booking.findUnique({
    where: { id: p.bookingId },
    include: { client: true },
  });
  if (!row || row.deletedAt) return bad("That booking couldn't be found.", 404);
  const amount = amountFor(row, p.kind);
  if (amount === null) return bad("This is already paid, or no longer due.");

  // A link is held while it's being paid, so paying it twice at once
  // can't take the money twice.
  if (p.linkId) {
    const held = await db.paymentLink.updateMany({
      where: {
        id: p.linkId,
        amount,
        OR: [
          { status: "open" },
          // Left half-paid by a request that never finished.
          {
            status: "paying",
            updatedAt: { lt: new Date(Date.now() - 120_000) },
          },
        ],
      },
      data: { status: "paying" },
    });
    if (held.count === 0) return bad("This link has already been used.");
  }
  const release = () =>
    p.linkId
      ? db.paymentLink
          .update({ where: { id: p.linkId }, data: { status: "open" } })
          .catch(() => null)
      : null;

  const session = sessionById(row.sessionId)!;
  const what =
    p.kind === "balance"
      ? "Balance"
      : p.kind === "full"
        ? "Paid in full"
        : "Deposit";
  let payment;
  try {
    payment = await createPayment(access.environment, access.accessToken, {
      token: p.token,
      // New for each try: Square answers a repeated key with the first
      // answer, so a declined card could never be retried.
      idempotencyKey: randomUUID(),
      cents: amount * 100,
      locationId: access.locationId,
      referenceId: row.id,
      email: row.client.email ?? "",
      note: `${what}${p.linkId ? " (payment link)" : " (taken by Dionna)"}: ${session.group}, ${session.name}. ${formatDay(row.day)} ${formatTime(row.start)}. ${row.client.name}`,
    });
  } catch (error) {
    await release();
    if (
      error instanceof SquareError &&
      error.status >= 400 &&
      error.status < 500
    ) {
      console.warn(`[charge] card declined: ${error.code}`);
      return bad(declineMessage(error.code), 402);
    }
    console.error("[charge] payment failed", error);
    return bad(
      "We couldn't reach the payment service. The card wasn't charged. Please try again in a minute.",
      502,
    );
  }

  // Record it. The money has been taken, so if saving fails the details
  // are logged in full to be put right by hand.
  const now = new Date();
  let updated: Booking;
  try {
    updated = await db.booking.update({
      where: { id: row.id },
      data:
        p.kind === "balance"
          ? {
              balanceMethod: "Card",
              balancePaidAt: now,
              balanceSquareId: payment.id,
              balanceReceiptUrl: payment.receiptUrl,
            }
          : {
              paid: amount,
              payMethod: null,
              squarePaymentId: payment.id,
              receiptUrl: payment.receiptUrl,
              // Which Square took it; a booking Dionna added stays marked
              // as hers.
              environment: isAdminAdded(row.environment)
                ? access.environment === "sandbox"
                  ? "admin-sandbox"
                  : "admin"
                : access.environment,
            },
    });
    if (p.linkId) {
      await db.paymentLink.update({
        where: { id: p.linkId },
        data: {
          status: "paid",
          paidAt: now,
          squarePaymentId: payment.id,
          receiptUrl: payment.receiptUrl,
        },
      });
    }
    // Any other open link for this booking is now out of date.
    await db.paymentLink.updateMany({
      where: { bookingId: row.id, status: "open" },
      data: { status: "void" },
    });
  } catch (error) {
    console.error(
      `[charge] PAID BUT NOT RECORDED: booking ${row.id}, ${p.kind} $${amount}, Square payment ${payment.id}`,
      error,
    );
    return bad(
      "The card was charged, but the booking couldn't be updated. Please tell Dionna.",
      500,
    );
  }

  // Emails: the client's thank-you with their receipt, and an alert
  // to Dionna when a client paid a link. A failed email never undoes a
  // payment.
  let emailed = false;
  const data = emailData(updated, row.client, p.origin);
  if (p.notify) {
    emailed = await sendPaymentEmail(updated, row.client, p.origin, {
      amount,
      kind: p.kind,
      method: "Card",
      squareReceipt: payment.receiptUrl,
    });
  }
  const alertTo = process.env.BOOKING_ALERT_TO?.trim();
  if (p.linkId && alertTo && data) {
    await sendEmail(
      ownerPaymentEmail(data, alertTo, {
        amount,
        kind: p.kind,
        bookingId: row.id,
      }),
    );
  }

  return {
    ok: true,
    booking: await adminView(updated),
    amount,
    receiptUrl: payment.receiptUrl,
    emailed,
  };
}

/* ---------- Refunds ---------- */

/** What can go back when a booking paid in full is cancelled: all of it
 *  except the deposit. `card` is what can go back to a card through
 *  Square; the rest was paid in person and is Dionna's to hand back. */
export function refundPlan(b: Booking) {
  const s = sessionById(b.sessionId);
  const keep = s?.deposit ?? 0;
  const balance = b.balancePaidAt ? b.price - b.paid : 0;
  const total = Math.max(0, b.paid + balance - keep - b.refunded);
  // Card payments, newest first: the balance, then the first payment
  // (of which the deposit is kept).
  const parts: { id: string; amount: number }[] = [];
  if (b.balanceSquareId && balance > 0) {
    parts.push({ id: b.balanceSquareId, amount: balance });
  }
  if (b.squarePaymentId && !b.payMethod && b.paid > keep) {
    parts.push({ id: b.squarePaymentId, amount: b.paid - keep });
  }
  let left = total;
  const steps: { id: string; amount: number }[] = [];
  for (const part of parts) {
    if (left <= 0) break;
    const take = Math.min(part.amount, left);
    steps.push({ id: part.id, amount: take });
    left -= take;
  }
  const card = steps.reduce((sum, x) => sum + x.amount, 0);
  return { total, card, inPerson: total - card, keep, steps };
}

/** Refunds what the plan allows back to the card(s) and records it.
 *  Returns what went back, or an error when Square said no. */
export async function refundBooking(bookingId: string) {
  const row = await db.booking.findUnique({ where: { id: bookingId } });
  if (!row)
    return { ok: false as const, error: "That booking couldn't be found." };
  const plan = refundPlan(row);
  if (plan.card === 0)
    return { ok: true as const, refunded: 0, inPerson: plan.inPerson };

  const access = await getSquareAccess();
  if (!access) {
    return {
      ok: false as const,
      error: "Square isn't connected, so the refund couldn't be sent.",
    };
  }
  let refunded = 0;
  const ids: string[] = [];
  for (const [i, step] of plan.steps.entries()) {
    try {
      const r = await refundPayment(access.environment, access.accessToken, {
        paymentId: step.id,
        cents: step.amount * 100,
        // One refund per payment per booking: a retry can't send it twice.
        idempotencyKey: `refund-${row.id}-${i}-${row.refunded}`,
        reason: "Booking cancelled (paid in full; deposit kept)",
      });
      refunded += step.amount;
      ids.push(r.id);
    } catch (error) {
      console.error(`[refund] booking ${row.id}, payment ${step.id}`, error);
      break;
    }
  }
  if (refunded > 0) {
    await db.booking.update({
      where: { id: row.id },
      data: {
        refunded: row.refunded + refunded,
        refundIds: [...row.refundIds, ...ids],
        refundedAt: new Date(),
      },
    });
  }
  if (refunded < plan.card) {
    return {
      ok: false as const,
      error:
        refunded > 0
          ? `Only $${refunded} of the refund went through. Refund the rest in your Square dashboard.`
          : "Square didn't accept the refund. Refund it in your Square dashboard.",
      refunded,
    };
  }
  return { ok: true as const, refunded, inPerson: plan.inPerson };
}
