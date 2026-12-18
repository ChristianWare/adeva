import "server-only";
import { revalidateTag } from "next/cache";
import type { Prisma } from "@prisma/client";
import { KEEP_DELETED_DAYS } from "@/lib/admin/data";
import { sessionById } from "@/lib/bookingConfig";
import { busyFor, formatDay } from "@/lib/bookingTimes";
import { db } from "@/lib/db";
import { EVENTS_TAG } from "@/lib/eventsData";
import { purgeHistory } from "@/lib/history";
import { bookingRows, orderRow, toKept } from "@/lib/moneyRows";
import { site as business } from "@/lib/siteSettings";

/** Trash, in the admin: bookings, clients and events Dionna deleted. A
 *  booking in Trash gives up its time on the website and its payment
 *  links stop working; a client goes with all their bookings; an event
 *  comes off the site. Any of them can be restored for 30 days, then
 *  they're deleted for good. Nothing is refunded or emailed either way,
 *  and money already paid stays in Payments: in Trash it's read off the
 *  booking, and once deleted for good it's kept as a KeptPayment. */

const DAY_MS = 86_400_000;

/** Statuses that hold a time (cancelled ones don't). */
const HOLDS_TIME = ["confirmed", "completed", "no-show"];

export type TrashIds = {
  bookings: string[];
  clients: string[];
  events: string[];
};

const MAX_IDS = 1000;

/** The ids sent from the admin, or null if they aren't any. */
export function readIds(v: unknown): TrashIds | null {
  const b = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const list = (x: unknown) =>
    Array.isArray(x)
      ? [...new Set(x.filter((i): i is string => typeof i === "string"))]
      : [];
  const ids = {
    bookings: list(b.bookings),
    clients: list(b.clients),
    events: list(b.events),
  };
  const n = ids.bookings.length + ids.clients.length + ids.events.length;
  return n > 0 && n <= MAX_IDS ? ids : null;
}

/** Moves bookings, clients (with their bookings) and events to Trash. */
export async function moveToTrash(ids: TrashIds, now = new Date()) {
  const count = await db.$transaction(async (tx) => {
    const clients = await tx.client.findMany({
      where: { id: { in: ids.clients }, deletedAt: null },
      select: { id: true },
    });
    const clientIds = clients.map((c) => c.id);
    const bookings = await tx.booking.findMany({
      where: {
        deletedAt: null,
        // A booking still being paid for is left alone.
        status: { not: "holding" },
        OR: [{ id: { in: ids.bookings } }, { clientId: { in: clientIds } }],
      },
      select: { id: true },
    });
    const bookingIds = bookings.map((b) => b.id);
    await tx.client.updateMany({
      where: { id: { in: clientIds } },
      data: { deletedAt: now },
    });
    await tx.booking.updateMany({
      where: { id: { in: bookingIds } },
      data: { deletedAt: now },
    });
    // A link sent to pay for one stops working.
    await tx.paymentLink.updateMany({
      where: { bookingId: { in: bookingIds }, status: "open" },
      data: { status: "void" },
    });
    const events = await tx.event.updateMany({
      where: { id: { in: ids.events }, deletedAt: null },
      data: { deletedAt: now },
    });
    // Bookings that went with their client count under the client.
    const own = bookings.filter((b) => ids.bookings.includes(b.id)).length;
    return clientIds.length + own + events.count;
  });
  if (ids.events.length) revalidateTag(EVENTS_TAG, { expire: 0 });
  return count;
}

type Tx = Prisma.TransactionClient;

/** Puts one booking back, if its time hasn't been booked since. */
async function bookingBack(tx: Tx, id: string): Promise<boolean> {
  const row = await tx.booking.findUnique({ where: { id } });
  if (!row?.deletedAt) return true;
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
    if (clash) return false;
  }
  await tx.booking.update({ where: { id }, data: { deletedAt: null } });
  return true;
}

/** Takes things out of Trash. A client comes back with the bookings that
 *  went with them; a booking brings its client back if they're in Trash
 *  too; an event comes back as a draft. A booking whose time has been
 *  booked since stays in Trash, and is named in `stuck`. */
export async function restoreFromTrash(ids: TrashIds) {
  const result = await db.$transaction(async (tx) => {
    // The same lock as booking, so nobody books a time meanwhile.
    await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(4207)::text");
    const stuck: string[] = [];
    let restored = 0;
    const tryBooking = async (id: string) => {
      if (await bookingBack(tx, id)) return true;
      const b = await tx.booking.findUnique({
        where: { id },
        include: { client: { select: { name: true } } },
      });
      if (b) {
        const s = sessionById(b.sessionId);
        stuck.push(
          `${b.client.name}'s ${s?.group ?? "session"} on ${formatDay(b.day, true)}`,
        );
      }
      return false;
    };

    const clients = await tx.client.findMany({
      where: { id: { in: ids.clients }, deletedAt: { not: null } },
    });
    for (const c of clients) {
      await tx.client.update({
        where: { id: c.id },
        data: { deletedAt: null },
      });
      restored += 1;
      const theirs = await tx.booking.findMany({
        where: { clientId: c.id, deletedAt: c.deletedAt },
        select: { id: true },
      });
      for (const b of theirs) await tryBooking(b.id);
    }

    const bookings = await tx.booking.findMany({
      where: { id: { in: ids.bookings }, deletedAt: { not: null } },
      select: { id: true, clientId: true },
    });
    for (const b of bookings) {
      if (!(await tryBooking(b.id))) continue;
      restored += 1;
      await tx.client.updateMany({
        where: { id: b.clientId, deletedAt: { not: null } },
        data: { deletedAt: null },
      });
    }

    // Back as a draft, so it doesn't reappear on the site unexpectedly.
    const events = await tx.event.updateMany({
      where: { id: { in: ids.events }, deletedAt: { not: null } },
      data: { deletedAt: null, published: false },
    });
    restored += events.count;
    return { restored, stuck };
  });
  if (ids.events.length) revalidateTag(EVENTS_TAG, { expire: 0 });
  return result;
}

/** Deletes things in Trash for good. A client goes with all their
 *  bookings, an event with its ticket orders. Their payments are kept
 *  first, for Payments and the accountant. */
export async function deleteForGood(ids: TrashIds) {
  const count = await db.$transaction(
    async (tx) => {
      const clients = await tx.client.findMany({
        where: { id: { in: ids.clients }, deletedAt: { not: null } },
        select: { id: true },
      });
      const clientIds = clients.map((c) => c.id);
      const bookings = await tx.booking.findMany({
        where: {
          OR: [
            { id: { in: ids.bookings }, deletedAt: { not: null } },
            { clientId: { in: clientIds } },
          ],
        },
        include: { client: { select: { name: true } } },
      });
      const events = await tx.event.findMany({
        where: { id: { in: ids.events }, deletedAt: { not: null } },
        select: { id: true },
      });
      const eventIds = events.map((e) => e.id);
      const orders = await tx.ticketOrder.findMany({
        where: { eventId: { in: eventIds } },
        include: { event: { select: { title: true } } },
      });

      const kept = [
        ...bookings.flatMap(bookingRows),
        ...orders.flatMap((o) => orderRow(o) ?? []),
      ].map(toKept);
      if (kept.length) {
        await tx.keptPayment.createMany({ data: kept, skipDuplicates: true });
      }
      // Payment links go with their booking.
      await tx.booking.deleteMany({
        where: { id: { in: bookings.map((b) => b.id) } },
      });
      await tx.client.deleteMany({ where: { id: { in: clientIds } } });
      await tx.ticketOrder.deleteMany({ where: { eventId: { in: eventIds } } });
      await tx.event.deleteMany({ where: { id: { in: eventIds } } });
      const own = bookings.filter((b) => ids.bookings.includes(b.id)).length;
      return clientIds.length + own + eventIds.length;
    },
    { timeout: 30_000 },
  );
  if (ids.events.length) revalidateTag(EVENTS_TAG, { expire: 0 });
  return count;
}

/** Everything in Trash now. */
export async function inTrash(where: {
  deletedAt: Prisma.DateTimeNullableFilter;
}) {
  const [bookings, clients, events] = await Promise.all([
    db.booking.findMany({ where, select: { id: true } }),
    db.client.findMany({ where, select: { id: true } }),
    db.event.findMany({ where, select: { id: true } }),
  ]);
  return {
    bookings: bookings.map((b) => b.id),
    clients: clients.map((c) => c.id),
    events: events.map((e) => e.id),
  };
}

/** Empty trash: everything in it, deleted for good. */
export async function emptyTrash() {
  return deleteForGood(await inTrash({ deletedAt: { not: null } }));
}

/** Deletes for good what's been in Trash more than 30 days, and change
 *  history over two years old. Run when the admin loads its bookings and
 *  by the daily reminders job. */
export async function purgeTrash(now = new Date()) {
  await purgeHistory(now);
  const before = new Date(now.getTime() - KEEP_DELETED_DAYS * DAY_MS);
  const old = await inTrash({ deletedAt: { lt: before } });
  if (!old.bookings.length && !old.clients.length && !old.events.length) {
    return 0;
  }
  return deleteForGood(old);
}
