/** Ticket sales for events, shared by the event page, the checkout and
 *  the server. */

/** The most tickets one order can have. */
export const MAX_PER_ORDER = 4;

/** Shown at checkout and in the confirmation email. PLACEHOLDER until
 *  Dionna confirms it. Refunds are made by hand in Square for now. */
export const TICKET_POLICY =
  "Full refund up to 48 hours before. After that, your ticket can be transferred to someone else.";

/** "$75", "$75.50", or "Free". */
export function centsLabel(cents: number) {
  if (cents <= 0) return "Free";
  const dollars = cents / 100;
  return `$${dollars.toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/** What the event page and checkout show about spots left. */
export type TicketStatus = {
  /** False when the event doesn't sell tickets here (or is gone). */
  selling: boolean;
  priceCents: number;
  spots: number;
  left: number;
  /** The event has started or finished. */
  over: boolean;
  /** Payments are set up (a free event doesn't need them). */
  canPay: boolean;
};

export type TicketRequest = {
  /** Square's one-time card token. Empty for a free event. */
  token: string;
  quantity: number;
  name: string;
  email: string;
  phone: string;
  agree: boolean;
};
