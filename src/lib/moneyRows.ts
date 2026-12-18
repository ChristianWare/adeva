import "server-only";
import type { Booking, KeptPayment, Prisma, TicketOrder } from "@prisma/client";
import type { Payment, PayMethod } from "@/lib/admin/data";
import { isTestEnv, sessionById } from "@/lib/bookingConfig";
import { todayAZ } from "@/lib/bookingTimes";

/** Every payment as one line of the accountant's spreadsheet: read off a
 *  booking or a ticket order, or kept after the booking, client or event
 *  was deleted for good (KeptPayment), so the money is never lost from
 *  the books. */

export type MoneyRow = {
  /** The booking's or order's id and the kind of payment. */
  key: string;
  date: string;
  type: string;
  client: string;
  item: string;
  method: string;
  where: string;
  amount: number;
  reference: string;
  test: boolean;
};

/** A booking's deposit (or full payment), balance and refund. */
export function bookingRows(
  b: Booking & { client: { name: string } },
): MoneyRow[] {
  const s = sessionById(b.sessionId);
  const item = `${s ? `${s.group}: ${s.name} (${b.day})` : b.sessionId}${
    b.discountCode && b.discount > 0
      ? ` · code ${b.discountCode}, -$${b.discount}`
      : ""
  }`;
  const test = isTestEnv(b.environment);
  const rows: MoneyRow[] = [];
  if (b.paid > 0) {
    rows.push({
      key: `${b.id}-d`,
      date: todayAZ(b.createdAt),
      type: b.paid >= b.price ? "Paid in full" : "Deposit",
      client: b.client.name,
      item,
      method: b.payMethod ?? "Card",
      where: b.payMethod ? "In person" : "Online (Square)",
      amount: b.paid,
      reference: b.squarePaymentId ?? b.id,
      test,
    });
  }
  if (b.balancePaidAt && b.balanceMethod) {
    rows.push({
      key: `${b.id}-b`,
      date: todayAZ(b.balancePaidAt),
      type: "Balance",
      client: b.client.name,
      item,
      method: b.balanceMethod,
      where: b.balanceSquareId ? "Online (Square)" : "In person",
      amount: b.price - b.paid,
      reference: b.balanceSquareId ?? b.id,
      test,
    });
  }
  if (b.refunded > 0 && b.refundedAt) {
    rows.push({
      key: `${b.id}-r`,
      date: todayAZ(b.refundedAt),
      type: "Refund",
      client: b.client.name,
      item,
      method: "Card",
      where: "Back to the card (Square)",
      amount: -b.refunded,
      reference: b.refundIds.join(" ") || b.id,
      test,
    });
  }
  return rows;
}

/** A paid ticket order (free ones aren't payments). */
export function orderRow(
  o: TicketOrder & { event: { title: string } },
): MoneyRow | null {
  if (o.status !== "paid" || o.amountCents <= 0) return null;
  return {
    key: `t-${o.id}`,
    date: todayAZ(o.createdAt),
    type: "Event tickets",
    client: o.name,
    item: `${o.quantity} × ${o.event.title}${
      o.discountCode && o.discountCents > 0
        ? ` · code ${o.discountCode}, -$${(o.discountCents / 100).toFixed(o.discountCents % 100 ? 2 : 0)}`
        : ""
    }`,
    // Added by Dionna and paid to her in person, or bought online.
    method: o.environment === "admin" ? (o.payMethod ?? "Cash") : "Card",
    where: o.environment === "admin" ? "In person" : "Online (Square)",
    amount: o.amountCents / 100,
    reference: o.squarePaymentId ?? o.id,
    test: o.environment === "sandbox",
  };
}

/** What's saved when the booking or event goes for good. */
export const toKept = (r: MoneyRow): Prisma.KeptPaymentCreateManyInput => ({
  id: r.key,
  date: r.date,
  type: r.type,
  client: r.client,
  item: r.item,
  method: r.method,
  taken: r.where,
  amountCents: Math.round(r.amount * 100),
  reference: r.reference,
  test: r.test,
});

export const keptRow = (k: KeptPayment): MoneyRow => ({
  key: k.id,
  date: k.date,
  type: k.type,
  client: k.client,
  item: k.item,
  method: k.method,
  where: k.taken,
  amount: k.amountCents / 100,
  reference: k.reference,
  test: k.test,
});

const KINDS: Record<string, Payment["kind"]> = {
  Deposit: "Deposit",
  "Paid in full": "Paid in full",
  Balance: "Balance",
  Refund: "Refund",
  "Event tickets": "Tickets",
};

/** A kept payment as the Payments page lists it. */
export const keptPayment = (k: KeptPayment): Payment => ({
  id: `k-${k.id}`,
  bookingId: "",
  clientId: "",
  on: k.date,
  kind: KINDS[k.type] ?? "Deposit",
  method: k.method as PayMethod,
  amount: k.amountCents / 100,
  online: k.taken !== "In person",
  kept: { name: k.client, what: k.item },
});
