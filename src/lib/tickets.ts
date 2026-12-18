/** Ticket sales for events, shared by the event page, the checkout and
 *  the server. */

/** The most tickets one order can have. */
export const MAX_PER_ORDER = 4;

/** The ticket policy until Dionna saves her own (Settings > Booking
 *  policy). Shown at checkout and in the ticket email, for paid events.
 *  Refunds, if she gives one, are made by hand in Square. */
export const TICKET_POLICY = "No refunds on event tickets.";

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
  /** Who's coming with them: one name for each ticket after the first. */
  guests: string[];
  agree: boolean;
  /** A discount code, as typed (checked again on the server). */
  code: string;
};
