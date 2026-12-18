import "server-only";
import type { Prisma } from "@prisma/client";
import type { Payment } from "@/lib/admin/data";
import { digits, isEmail } from "@/lib/bookingRequest";
import { todayAZ } from "@/lib/bookingTimes";
import { db } from "@/lib/db";
import { ownerTicketEmail, ticketEmail } from "@/lib/email/tickets";
import { sendEmail } from "@/lib/email/send";
import { toListed } from "@/lib/events";
import { rowToSite } from "@/lib/eventsData";
import { createPayment, declineMessage } from "@/lib/square/api";
import { getSquareAccess } from "@/lib/square/connection";
import { SquareError } from "@/lib/square/http";
import {
  MAX_PER_ORDER,
  centsLabel,
  type TicketRequest,
  type TicketStatus,
} from "@/lib/tickets";
import { primeSite } from "@/lib/siteSettings";

/** Selling event tickets: what's left, buying (or saving a free spot),
 *  and the orders as the admin shows them. */

const HOLD_MS = 5 * 60_000;

/** Orders that take up spots: paid ones, and holds still being paid. */
const takenWhere = (now: Date): Prisma.TicketOrderWhereInput => ({
  OR: [{ status: "paid" }, { status: "holding", holdUntil: { gt: now } }],
});

async function used(
  tx: Prisma.TransactionClient | typeof db,
  eventId: string,
  now = new Date(),
) {
  const sum = await tx.ticketOrder.aggregate({
    where: { eventId, ...takenWhere(now) },
    _sum: { quantity: true },
  });
  return sum._sum.quantity ?? 0;
}

/** Spots sold so far for each event, paid orders only. */
export async function soldByEvent(): Promise<Map<string, number>> {
  const rows = await db.ticketOrder.groupBy({
    by: ["eventId"],
    where: { status: "paid" },
    _sum: { quantity: true },
  });
  return new Map(rows.map((r) => [r.eventId, r._sum.quantity ?? 0]));
}

/** What the event page and checkout show. Read fresh every time. */
export async function ticketStatus(eventId: string): Promise<TicketStatus> {
  const row = await db.event.findUnique({ where: { id: eventId } });
  if (!row || row.deletedAt || !row.published || !row.sellTickets || !row.spots) {
    return { selling: false, priceCents: 0, spots: 0, left: 0, over: false, canPay: false };
  }
  const price = row.priceCents ?? 0;
  const access = price > 0 ? await getSquareAccess() : null;
  return {
    selling: true,
    priceCents: price,
    spots: row.spots,
    left: Math.max(0, row.spots - (await used(db, eventId))),
    over: row.start.getTime() <= Date.now(),
    canPay: price === 0 || Boolean(access?.locationId),
  };
}

const pick = (s: unknown, max: number) =>
  typeof s === "string" ? s.trim().slice(0, max) : "";

export function readTicketRequest(body: unknown): TicketRequest | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  return {
    token: pick(b.token, 2000),
    quantity: typeof b.quantity === "number" ? b.quantity : NaN,
    name: pick(b.name, 120),
    email: pick(b.email, 200).toLowerCase(),
    phone: pick(b.phone, 40),
    agree: b.agree === true,
  };
}

export type TicketResult =
  | {
      ok: true;
      id: string;
      quantity: number;
      paidCents: number;
      receiptUrl: string | null;
      testMode: boolean;
      emailed: boolean;
    }
  | { ok: false; status: number; error: string; soldOut?: boolean };

/** Holds the spots, charges the card (unless the event is free), then
 *  marks the order paid and sends both emails. */
export async function buyTickets(
  eventId: string,
  r: TicketRequest,
  origin: string,
): Promise<TicketResult> {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  if (!Number.isInteger(r.quantity) || r.quantity < 1 || r.quantity > MAX_PER_ORDER) {
    return { ok: false, status: 400, error: `Choose 1 to ${MAX_PER_ORDER} tickets.` };
  }
  if (r.name.length < 2 || !isEmail(r.email) || digits(r.phone).length < 10) {
    return { ok: false, status: 400, error: "Please check your name, email and phone." };
  }
  if (!r.agree) {
    return { ok: false, status: 400, error: "Please agree to the refund policy." };
  }

  const event = await db.event.findUnique({ where: { id: eventId } });
  if (!event || event.deletedAt || !event.published || !event.sellTickets || !event.spots) {
    return { ok: false, status: 404, error: "Tickets for this event aren't on sale." };
  }
  if (event.start.getTime() <= Date.now()) {
    return { ok: false, status: 409, error: "This event has already started." };
  }

  const unit = event.priceCents ?? 0;
  const total = unit * r.quantity;
  const free = total === 0;
  const access = free ? null : await getSquareAccess();
  if (!free && !access?.locationId) {
    return {
      ok: false,
      status: 503,
      error: "Online payments aren't set up right now. Please text Dionna for a spot.",
    };
  }
  if (!free && !r.token) {
    return { ok: false, status: 400, error: "Please enter your card details." };
  }
  const environment = access?.environment ?? "sandbox";
  const now = new Date();

  // 1. Hold the spots. The lock makes buyers for the same event take
  //    turns, so the last spot can't be sold twice.
  const held = await db.$transaction(async (tx) => {
    await tx.$queryRawUnsafe("SELECT pg_advisory_xact_lock(4208)::text");
    const left = event.spots! - (await used(tx, eventId, now));
    if (left < r.quantity) return { left };
    const order = await tx.ticketOrder.create({
      data: {
        eventId,
        name: r.name,
        email: r.email,
        phone: r.phone,
        quantity: r.quantity,
        amountCents: total,
        status: free ? "paid" : "holding",
        holdUntil: free ? null : new Date(now.getTime() + HOLD_MS),
        environment,
      },
    });
    return { order };
  });
  if (!("order" in held) || !held.order) {
    const left = Math.max(0, held.left ?? 0);
    return {
      ok: false,
      status: 409,
      soldOut: left === 0,
      error:
        left === 0
          ? "Sorry, this event just sold out. Your card wasn't charged."
          : `Only ${left} ${left === 1 ? "spot is" : "spots are"} left. Please choose fewer tickets.`,
    };
  }
  const order = held.order;

  // 2. Charge the card.
  let payment: { id: string; receiptUrl: string | null } | null = null;
  if (!free && access?.locationId) {
    try {
      payment = await createPayment(access.environment, access.accessToken, {
        token: r.token,
        idempotencyKey: order.id,
        cents: total,
        locationId: access.locationId,
        referenceId: order.id,
        email: r.email,
        note: `${r.quantity} × ${event.title} ticket${r.quantity === 1 ? "" : "s"}. ${r.name}`,
      });
    } catch (error) {
      await db.ticketOrder.delete({ where: { id: order.id } }).catch(() => null);
      if (error instanceof SquareError && error.status >= 400 && error.status < 500) {
        console.warn(`[tickets] card declined: ${error.code}`);
        return { ok: false, status: 402, error: declineMessage(error.code) };
      }
      console.error("[tickets] payment failed", error);
      return {
        ok: false,
        status: 502,
        error: "We couldn't reach the payment service. Your card wasn't charged. Please try again in a minute.",
      };
    }

    try {
      await db.ticketOrder.update({
        where: { id: order.id },
        data: {
          status: "paid",
          holdUntil: null,
          squarePaymentId: payment.id,
          receiptUrl: payment.receiptUrl,
        },
      });
    } catch (error) {
      console.error(
        `[tickets] PAID BUT NOT CONFIRMED: order ${order.id}, Square payment ${payment.id}, ${r.email}`,
        error,
      );
    }
  }

  // 3. Emails. A failed email never undoes the order.
  const listed = toListed(rowToSite(event));
  const sold = await used(db, eventId);
  const data = {
    id: order.id,
    event: listed,
    quantity: r.quantity,
    unitCents: unit,
    totalCents: total,
    name: r.name,
    email: r.email,
    phone: r.phone,
    receiptUrl: payment?.receiptUrl ?? null,
    paymentId: payment?.id ?? null,
    testMode: !free && environment === "sandbox",
    sold,
    spots: event.spots,
    origin,
  };
  const alertTo = process.env.BOOKING_ALERT_TO?.trim();
  if (!alertTo) {
    console.warn("[email] BOOKING_ALERT_TO isn't set, so no ticket alert was sent.");
  }
  const [emailed] = await Promise.all([
    sendEmail(ticketEmail(data)),
    alertTo ? sendEmail(ownerTicketEmail(data, alertTo)) : false,
  ]);
  if (emailed) {
    await db.ticketOrder
      .update({ where: { id: order.id }, data: { emailedAt: new Date() } })
      .catch(() => null);
  }

  return {
    ok: true,
    id: order.id,
    quantity: r.quantity,
    paidCents: total,
    receiptUrl: payment?.receiptUrl ?? null,
    testMode: data.testMode,
    emailed,
  };
}

/* ---------- The admin ---------- */

export type Attendee = {
  id: string;
  name: string;
  email: string;
  phone: string;
  quantity: number;
  paid: string;
  on: string;
  testMode: boolean;
};

/** Who's coming to an event: paid orders, oldest first. */
export async function attendees(eventId: string): Promise<Attendee[]> {
  const rows = await db.ticketOrder.findMany({
    where: { eventId, status: "paid" },
    orderBy: { createdAt: "asc" },
  });
  return rows.map((o) => ({
    id: o.id,
    name: o.name,
    email: o.email,
    phone: o.phone,
    quantity: o.quantity,
    paid: centsLabel(o.amountCents),
    on: todayAZ(o.createdAt),
    testMode: o.environment === "sandbox" && o.amountCents > 0,
  }));
}

/** Paid ticket orders as payments, for the admin's Payments page. Free
 *  spots aren't payments, so they're left out. */
export async function ticketPayments(): Promise<Payment[]> {
  const rows = await db.ticketOrder.findMany({
    where: { status: "paid", amountCents: { gt: 0 } },
    include: { event: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((o) => ({
    id: `t-${o.id}`,
    bookingId: "",
    clientId: "",
    on: todayAZ(o.createdAt),
    kind: "Tickets",
    method: "Card",
    amount: o.amountCents / 100,
    online: true,
    ticket: {
      eventId: o.eventId,
      title: o.event.title,
      name: o.name,
      quantity: o.quantity,
    },
  }));
}
