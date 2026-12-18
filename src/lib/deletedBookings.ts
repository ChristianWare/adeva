import "server-only";
import { KEEP_DELETED_DAYS } from "@/lib/admin/data";
import { busyFor } from "@/lib/bookingTimes";
import { db } from "@/lib/db";
import { site as business } from "@/lib/siteSettings";

/** Deleting a booking in the admin, in two steps. Delete puts it under
 *  Bookings > Deleted: its time opens up on the website, its open payment
 *  links stop working, and every other page leaves it out. It can be
 *  restored from there for 30 days. After that, or with "Delete for good",
 *  it's removed from the database. Nothing is refunded or emailed either
 *  way: money already paid stays in Square. */

const DAY_MS = 86_400_000;

/** Statuses that hold a time (cancelled ones don't). */
const HOLDS_TIME = ["confirmed", "completed", "no-show"];

type Result = { ok: true } | { ok: false; status: number; error: string };

/** Moves a booking to Deleted. */
export async function softDelete(id: string): Promise<Result> {
  const row = await db.booking.findUnique({ where: { id } });
  if (!row || row.status === "holding") {
    return { ok: false, status: 404, error: "That booking is already gone." };
  }
  if (row.deletedAt) return { ok: true };
  await db.$transaction([
    db.booking.update({ where: { id }, data: { deletedAt: new Date() } }),
    // A link sent to pay for it stops working.
    db.paymentLink.updateMany({
      where: { bookingId: id, status: "open" },
      data: { status: "void" },
    }),
  ]);
  return { ok: true };
}

/** Puts a deleted booking back, if its time hasn't been booked since. */
export async function restore(id: string): Promise<Result> {
  return db.$transaction(async (tx) => {
    // The same lock as booking, so nobody books the time meanwhile.
    await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(4207)::text");
    const row = await tx.booking.findUnique({ where: { id } });
    if (!row || !row.deletedAt) {
      return {
        ok: false as const,
        status: 404,
        error: "That booking isn't in Deleted any more.",
      };
    }
    if (HOLDS_TIME.includes(row.status)) {
      const gap = business().hours.gap;
      const others = await tx.booking.findMany({
        where: {
          day: row.day,
          id: { not: id },
          deletedAt: null,
          OR: [
            { status: { in: HOLDS_TIME } },
            { status: "holding", holdUntil: { gt: new Date() } },
          ],
        },
        select: { day: true, start: true, length: true },
      });
      const clash = others
        .map((b) => busyFor(b.day, b.start, b.length, gap))
        .some((b) => row.start < b.end && row.start + row.length > b.start);
      if (clash) {
        return {
          ok: false as const,
          status: 409,
          error:
            "That time has been booked since, so this booking can't come back. Add a new booking for them instead.",
        };
      }
    }
    await tx.booking.update({ where: { id }, data: { deletedAt: null } });
    return { ok: true as const };
  });
}

/** Removes a deleted booking for good, with its payment links. Only one
 *  that's already in Deleted. */
export async function deleteForever(id: string): Promise<Result> {
  const gone = await db.booking.deleteMany({
    where: { id, deletedAt: { not: null } },
  });
  if (gone.count === 0) {
    return {
      ok: false,
      status: 404,
      error: "That booking isn't in Deleted any more.",
    };
  }
  return { ok: true };
}

/** Removes bookings deleted more than 30 days ago. Run when the admin
 *  loads its bookings and by the daily reminders job. */
export async function purgeDeleted(now = new Date()) {
  const before = new Date(now.getTime() - KEEP_DELETED_DAYS * DAY_MS);
  const gone = await db.booking.deleteMany({
    where: { deletedAt: { lt: before } },
  });
  return gone.count;
}
