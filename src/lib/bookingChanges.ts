import "server-only";
import type { AdminBooking } from "@/lib/admin/data";
import { PAY_METHODS, type PayMethod } from "@/lib/admin/data";
import { isTestEnv, sessionById } from "@/lib/bookingConfig";
import { busyFor, startsAt, todayAZ } from "@/lib/bookingTimes";
import { Prisma } from "@prisma/client";
import { asChild, readChild, takenWhere } from "@/lib/bookings";
import { db } from "@/lib/db";
import { adminView, refundBooking, voidLinks } from "@/lib/payments";
import { paymentEmail } from "@/lib/email/payments";
import { receiptAttachment } from "@/lib/pdf/render";
import { receiptPath } from "@/lib/receiptKey";
import { getVenue } from "@/lib/venue";
import {
  cancelledEmail,
  movedEmail,
  restoredEmail,
  type ChangeEmailData,
} from "@/lib/email/changes";
import { sendEmail, type Email } from "@/lib/email/send";
import { primeSite, site as business } from "@/lib/siteSettings";

/** Changes Dionna makes to a saved booking in the admin. Each is saved
 *  for real, and the ones the client should know about (moved,
 *  cancelled, back on, paid up) can email them. */

type Notify = { notify: boolean; message: string };

/** On a cancel: send back what the policy allows (paid in full: all but
 *  the deposit) to the card it came from. */
type Refund = { refund: boolean };

export type BookingChange =
  | ({
      action: "status";
      status: "completed" | "no-show" | "cancelled" | "confirmed";
    } & Notify &
      Refund)
  | ({ action: "reschedule"; day: string; time: number } & Notify)
  | ({ action: "balance"; method: PayMethod } & Notify)
  | { action: "reviewed" }
  | { action: "note"; text: string }
  /** Who the session is for: a child's name and date of birth, or null
   *  when it's for the client. */
  | {
      action: "child";
      child: { name: string; dob: string } | "bad-dob" | null;
    };

const text = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/** Tidies what the admin sent, without trusting any of it. */
export function readChange(body: unknown): BookingChange | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const notify = { notify: b.notify === true, message: text(b.message, 1000) };
  switch (b.action) {
    case "status":
      return b.status === "completed" ||
        b.status === "no-show" ||
        b.status === "cancelled" ||
        b.status === "confirmed"
        ? {
            action: "status",
            status: b.status,
            ...notify,
            refund: b.refund === true,
          }
        : null;
    case "reschedule":
      return typeof b.time === "number"
        ? {
            action: "reschedule",
            day: text(b.day, 10),
            time: b.time,
            ...notify,
          }
        : null;
    case "balance":
      return PAY_METHODS.includes(b.method as PayMethod)
        ? { action: "balance", method: b.method as PayMethod, ...notify }
        : null;
    case "reviewed":
      return { action: "reviewed" };
    case "note": {
      const t = text(b.text, 2000);
      return t ? { action: "note", text: t } : null;
    }
    case "child":
      return { action: "child", child: readChild(b.child) };
    default:
      return null;
  }
}

export type ChangeResult =
  | {
      ok: true;
      booking: AdminBooking;
      emailed: boolean;
      refunded?: number;
      refundError?: string | null;
    }
  | { ok: false; status: number; error: string };

const bad = (error: string, status = 409) =>
  ({ ok: false, status, error }) as const;

/** Is the time free, leaving this booking itself out? Run inside the
 *  booking lock. */
async function free(
  tx: Parameters<Parameters<typeof db.$transaction>[0]>[0],
  id: string,
  day: string,
  start: number,
  length: number,
) {
  await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(4207)::text");
  const sameDay = await tx.booking.findMany({
    where: { day, id: { not: id }, ...takenWhere(new Date()) },
    select: { day: true, start: true, length: true },
  });
  return !sameDay
    .map((b) => busyFor(b.day, b.start, b.length, business().hours.gap))
    .some((b) => start < b.end && start + length > b.start);
}

export async function changeBooking(
  id: string,
  change: BookingChange,
  opts: { origin: string; owner: boolean },
): Promise<ChangeResult> {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const row = await db.booking.findUnique({
    where: { id },
    include: { client: true },
  });
  if (!row || row.status === "holding") {
    return bad("That booking couldn't be found.", 404);
  }
  if (row.deletedAt) {
    return bad("This booking is in Deleted. Restore it first.", 409);
  }
  const session = sessionById(row.sessionId);
  if (!session) return bad("That booking's session no longer exists.", 404);

  const now = new Date();
  // What the client is emailed, once the change is saved.
  let email: ((d: ChangeEmailData) => Email) | null = null;
  let message = "";
  // Send the receipt PDF with the email (a payment).
  let withReceipt = false;
  let data: Parameters<typeof db.booking.update>[0]["data"];

  switch (change.action) {
    case "status": {
      const to = change.status;
      message = change.message;
      if (to === "cancelled") {
        if (row.status !== "confirmed") {
          return bad("Only an upcoming booking can be cancelled.");
        }
        data = { status: "cancelled", cancelledAt: now };
        if (change.notify) email = cancelledEmail;
      } else if (to === "completed" || to === "no-show") {
        // A no-show can be marked after the session was counted as done.
        const ok =
          row.status === "confirmed" ||
          (to === "no-show" && row.status === "completed");
        if (!ok) {
          return bad("This booking has already changed. Refresh the page.");
        }
        data = { status: to };
      } else {
        // Back to confirmed: undoing "done" or "no-show", or restoring a
        // cancelled booking (only if nobody has taken the time since).
        if (row.status === "confirmed") {
          return bad("This booking is already confirmed.");
        }
        if (row.status === "cancelled") {
          const ok = await db.$transaction(async (tx) => {
            if (!(await free(tx, row.id, row.day, row.start, row.length))) {
              return false;
            }
            await tx.booking.update({
              where: { id: row.id },
              data: { status: "confirmed", cancelledAt: null },
            });
            return true;
          });
          if (!ok) {
            return bad(
              "That time has been booked since. Reschedule it instead.",
            );
          }
          data = {};
          if (change.notify) email = restoredEmail;
        } else {
          data = { status: "confirmed" };
        }
      }
      break;
    }

    case "reschedule": {
      if (row.status !== "confirmed") {
        return bad("Only an upcoming booking can be moved.");
      }
      const { day, time } = change;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < todayAZ(now)) {
        return bad("Please choose a date from today on.", 400);
      }
      if (!Number.isInteger(time) || time < 0 || time + row.length > 24 * 60) {
        return bad("Please choose a time.", 400);
      }
      const ok = await db.$transaction(async (tx) => {
        if (!(await free(tx, row.id, day, time, row.length))) return false;
        await tx.booking.update({
          where: { id: row.id },
          data: { day, start: time },
        });
        return true;
      });
      if (!ok) {
        return bad(
          "Something else is booked at that time. Please choose another.",
        );
      }
      data = {};
      message = change.message;
      if (change.notify) {
        const from = { day: row.day, time: row.start };
        email = (d) => movedEmail(d, from);
      }
      break;
    }

    case "balance": {
      if (row.status !== "confirmed" && row.status !== "completed") {
        return bad("This booking has been cancelled.");
      }
      if (row.balancePaidAt) return bad("The balance is already marked paid.");
      if (row.paid >= row.price) return bad("Nothing is left to pay.");
      data = { balanceMethod: change.method, balancePaidAt: now };
      message = change.message;
      // The thank-you and receipt always go: paying is never silent.
      {
        const method = change.method;
        const amount = row.price - row.paid;
        const after = startsAt(row.day, row.start) <= now.getTime();
        email = (d) =>
          paymentEmail(d, {
            amount,
            kind: "balance",
            method,
            squareReceipt: null,
            after,
          });
        withReceipt = true;
      }
      break;
    }

    case "reviewed":
      if (!opts.owner) return bad("Only the owner can do that.", 403);
      data = { flagsReviewed: true };
      break;

    case "note": {
      if (!opts.owner) return bad("Only the owner can do that.", 403);
      const notes = Array.isArray(row.notes) ? row.notes : [];
      data = { notes: [...notes, { on: todayAZ(now), text: change.text }] };
      break;
    }

    case "child":
      if (change.child === "bad-dob") {
        return bad("The child's date of birth doesn't look right.", 400);
      }
      data = { child: change.child ?? Prisma.DbNull };
      break;
  }

  let updated = await db.booking.update({ where: { id: row.id }, data });

  // A cancel stops any payment link, and may refund a full payment.
  let refunded = 0;
  let refundError: string | null = null;
  if (change.action === "status" && change.status === "cancelled") {
    await voidLinks(row.id);
    if (change.refund) {
      const r = await refundBooking(row.id);
      refunded = r.refunded ?? 0;
      if (!r.ok) refundError = r.error;
      if (refunded > 0) {
        updated = await db.booking.findUniqueOrThrow({ where: { id: row.id } });
      }
    }
  }

  let emailed = false;
  if (email && row.client.email) {
    const child = asChild(row.child);
    const receipt = withReceipt ? await receiptAttachment(row.id) : null;
    emailed = await sendEmail({
      ...email({
        session,
        day: updated.day,
        time: updated.start,
        location: updated.location === "zoom" ? "zoom" : "studio",
        name: row.client.name,
        email: row.client.email,
        child: child?.name ? { name: child.name } : null,
        price: updated.price,
        paid: updated.paid,
        testMode: isTestEnv(updated.environment),
        origin: opts.origin,
        message,
        receipt: `${opts.origin}${receiptPath(row.id)}`,
        refunded,
        attached: receipt ? [receipt.filename] : undefined,
        venue: await getVenue(),
      }),
      attachments: receipt ? [receipt] : undefined,
    });
  }

  return {
    ok: true,
    booking: await adminView(updated),
    emailed,
    refunded,
    refundError,
  };
}
