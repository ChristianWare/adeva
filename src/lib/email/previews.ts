import "server-only";
import { addDays } from "@/lib/admin/data";
import { HOURS, sessionById, type SessionId } from "@/lib/bookingConfig";
import { todayAZ, weekday } from "@/lib/bookingTimes";
import { toListed } from "@/lib/events";
import { clientEmail, ownerEmail, type BookingEmailData } from "./booking";
import {
  cancelledEmail,
  movedEmail,
  paidEmail,
  restoredEmail,
  type ChangeEmailData,
} from "./changes";
import {
  ownerPaymentEmail,
  payLinkEmail,
  paymentReceivedEmail,
} from "./payments";
import {
  reminderSoonEmail,
  reminderTomorrowEmail,
  thankYouEmail,
} from "./reminders";
import type { Email } from "./send";
import { ownerTicketEmail, ticketEmail, type TicketEmailData } from "./tickets";

/** Every email the site sends, filled in with made-up sample details, for
 *  the admin's Emails page (Settings > See every email). Nothing here is
 *  a real booking. */

export type EmailPreview = {
  key: string;
  group: "To clients" | "To you";
  label: string;
  /** When it goes out. */
  when: string;
  email: Email;
};

const session = (id: SessionId) => sessionById(id)!;

/** The first day the studio is open, from `day` on (or back, step -1),
 *  so the sample dates look like real ones. */
function openDay(day: string, step: 1 | -1 = 1) {
  let d = day;
  for (let i = 0; i < 14 && !HOURS.days.includes(weekday(d)); i++) {
    d = addDays(d, step);
  }
  return d;
}

export function emailPreviews(origin: string): EmailPreview[] {
  const today = todayAZ();
  const soon = openDay(addDays(today, 9));
  const moved = openDay(addDays(soon, 1));
  const lastVisit = openDay(today, -1);
  const later = addDays(today, 13);
  const sample = "sample.client@example.com";

  const booking = (over: Partial<BookingEmailData> = {}): BookingEmailData => ({
    id: "sample-booking",
    session: session("bio-first"),
    day: soon,
    time: 13 * 60,
    location: "studio",
    name: "Maya Rivera",
    email: sample,
    phone: "(602) 555-0142",
    child: null,
    firstVisit: true,
    price: 275,
    paid: 100,
    receiptUrl: `${origin}/book`,
    paymentId: "SAMPLE-PAYMENT-ID",
    testMode: false,
    intake: null,
    notes: "",
    origin,
    ...over,
  });

  const change = (over: Partial<ChangeEmailData> = {}): ChangeEmailData => ({
    session: session("bio-first"),
    day: soon,
    time: 13 * 60,
    location: "studio",
    name: "Maya Rivera",
    email: sample,
    child: null,
    price: 275,
    paid: 100,
    testMode: false,
    origin,
    message: "",
    ...over,
  });

  const event = toListed({
    id: "sample-event",
    title: "Fall Into Fascia: Group Class",
    kind: "workshop",
    start: `${later}T10:00:00-07:00`,
    end: `${later}T11:30:00-07:00`,
    venue: "Sample venue, Phoenix",
    address: "123 Sample St, Phoenix, AZ 85012",
    price: "$35",
    summary: "Sample event for the email preview.",
    photos: [],
    tickets: { priceCents: 3500, spots: 20 },
  });
  const tickets = (over: Partial<TicketEmailData> = {}): TicketEmailData => ({
    id: "sample-order",
    event,
    quantity: 2,
    unitCents: 3500,
    totalCents: 7000,
    name: "Maya Rivera",
    email: sample,
    phone: "(602) 555-0142",
    receiptUrl: `${origin}/events`,
    paymentId: "SAMPLE-PAYMENT-ID",
    testMode: false,
    sold: 12,
    spots: 20,
    origin,
    ...over,
  });

  const alertTo = "you@example.com";

  return [
    {
      key: "booked-studio",
      group: "To clients",
      label: "Booking confirmed (studio)",
      when: "Right after someone books and pays the deposit online.",
      email: clientEmail(booking()),
    },
    {
      key: "booked-zoom",
      group: "To clients",
      label: "Booking confirmed (Zoom)",
      when: "Right after someone books a Zoom session, paid in full.",
      email: clientEmail(
        booking({
          session: session("fascia"),
          location: "zoom",
          time: 11 * 60,
          firstVisit: false,
          price: 175,
          paid: 175,
        }),
      ),
    },
    {
      key: "booked-admin",
      group: "To clients",
      label: "Booking you added",
      when: "When you add a booking in the admin with “Email the client” on.",
      email: clientEmail(
        booking({
          session: session("etr-bach"),
          time: 14 * 60,
          firstVisit: false,
          price: 175,
          paid: 0,
          receiptUrl: null,
        }),
      ),
    },
    {
      key: "remind-soon",
      group: "To clients",
      label: "Reminder: 3 days before",
      when: "Every morning, for sessions 3 days away (Settings > Reminders).",
      email: reminderSoonEmail(change()),
    },
    {
      key: "remind-tomorrow",
      group: "To clients",
      label: "Reminder: the day before",
      when: "Every morning, for tomorrow's sessions (Settings > Reminders).",
      email: reminderTomorrowEmail(change()),
    },
    {
      key: "thank-you",
      group: "To clients",
      label: "Thank you: the day after",
      when: "The morning after a session, unless it was a no-show (Settings > Reminders).",
      email: thankYouEmail(change({ day: lastVisit })),
    },
    {
      key: "booked-link",
      group: "To clients",
      label: "Booking you added, with a pay link",
      when: "When you add a booking with “Send a payment link” and “Email the client” on.",
      email: clientEmail(
        booking({
          paid: 0,
          receiptUrl: null,
          payLink: {
            url: `${origin}/pay/sample`,
            amount: 100,
            label: "deposit",
          },
        }),
      ),
    },
    {
      key: "pay-link",
      group: "To clients",
      label: "Payment link",
      when: "When you email a payment link from a booking.",
      email: payLinkEmail(
        change({ message: "Here's the link for the rest. See you Friday!" }),
        { url: `${origin}/pay/sample`, amount: 175, kind: "balance" },
      ),
    },
    {
      key: "paid-online",
      group: "To clients",
      label: "Payment received (card or link)",
      when: "When a client pays a link, or you take their card in the admin.",
      email: paymentReceivedEmail(
        change({ paid: 100, receipt: `${origin}/admin/emails` }),
        { amount: 100, kind: "deposit", receiptUrl: `${origin}/admin/emails` },
      ),
    },
    {
      key: "moved",
      group: "To clients",
      label: "Moved to a new time",
      when: "When you reschedule a booking with “Email” on.",
      email: movedEmail(
        change({
          day: moved,
          time: 15 * 60,
          message: "Thank you for being flexible. See you then!",
        }),
        { day: soon, time: 13 * 60 },
      ),
    },
    {
      key: "cancelled",
      group: "To clients",
      label: "Cancelled",
      when: "When you cancel a booking with “Email” on.",
      email: cancelledEmail(
        change({
          message:
            "I'm so sorry, something came up. Text me and we'll find a new time.",
        }),
      ),
    },
    {
      key: "cancelled-refund",
      group: "To clients",
      label: "Cancelled, with a refund",
      when: "When you cancel a booking paid in full and refund it.",
      email: cancelledEmail(change({ paid: 275, refunded: 175 })),
    },
    {
      key: "restored",
      group: "To clients",
      label: "Back on after a cancel",
      when: "When you restore a cancelled booking with “Email” on.",
      email: restoredEmail(change()),
    },
    {
      key: "paid",
      group: "To clients",
      label: "Payment received",
      when: "When you mark the balance paid with “Email” on.",
      email: paidEmail(
        change({ day: lastVisit, receipt: `${origin}/admin/emails` }),
        "Card",
      ),
    },
    {
      key: "tickets",
      group: "To clients",
      label: "Event tickets",
      when: "Right after someone buys tickets on the site.",
      email: ticketEmail(tickets()),
    },
    {
      key: "free-spot",
      group: "To clients",
      label: "Free event spot",
      when: "Right after someone saves a spot at a free event.",
      email: ticketEmail(
        tickets({
          quantity: 1,
          unitCents: 0,
          totalCents: 0,
          receiptUrl: null,
          paymentId: null,
        }),
      ),
    },
    {
      key: "owner-booking",
      group: "To you",
      label: "New booking",
      when: "Sent to you when someone books online.",
      email: ownerEmail(
        booking({
          intake: {
            dob: "1988-04-02",
            address: "",
            occupation: "Teacher",
            goals: ["Sleep better", "Less tension in my shoulders", ""],
            conditions: ["Diabetes"],
            otherCondition: "",
            diagnoses: [],
            otherDiagnosis: "",
            emName: "Sam Rivera",
            emRelation: "Spouse or partner",
            emPhone: "(602) 555-0100",
            waiver: true,
            photo: "yes",
            signature: "Maya Rivera",
          },
          notes: "Looking forward to it!",
        }),
        alertTo,
      ),
    },
    {
      key: "owner-paid",
      group: "To you",
      label: "A client paid a link",
      when: "Sent to you when a client pays a payment link.",
      email: ownerPaymentEmail(change(), alertTo, {
        amount: 175,
        kind: "balance",
        bookingId: "sample-booking",
      }),
    },
    {
      key: "owner-tickets",
      group: "To you",
      label: "Tickets sold",
      when: "Sent to you when someone buys tickets.",
      email: ownerTicketEmail(tickets(), alertTo),
    },
  ];
}
