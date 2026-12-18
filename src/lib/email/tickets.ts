import "server-only";
import type { ListedEvent } from "@/lib/events";
import { centsLabel } from "@/lib/tickets";
import {
  C,
  clientFooter,
  emailLogo,
  esc,
  h2,
  layout,
  p,
  rows,
  type Row,
} from "./booking";
import type { Email } from "./send";
import { site as business } from "@/lib/siteSettings";

/** The two emails sent when someone buys tickets (or saves a free spot):
 *  their confirmation, and the alert to Dionna. */

export type TicketEmailData = {
  id: string;
  event: ListedEvent;
  quantity: number;
  unitCents: number;
  totalCents: number;
  name: string;
  email: string;
  phone: string;
  /** Who's coming with them. */
  guests: string[];
  /** A discount code used, and the cents it took off. */
  discount?: { code: string; cents: number };
  receiptUrl: string | null;
  paymentId: string | null;
  testMode: boolean;
  /** Spots taken after this order, out of `spots`. */
  sold: number;
  spots: number;
  origin: string;
};

const tickets = (n: number) => `${n} ${n === 1 ? "ticket" : "tickets"}`;
const spotsWord = (n: number) => `${n} ${n === 1 ? "spot" : "spots"}`;

const testLine = (d: TicketEmailData) =>
  d.testMode
    ? p(
        `<strong>Test mode.</strong> Paid with a Square test card. No real money moved.`,
        true,
      )
    : "";

export function ticketEmail(d: TicketEmailData): Email {
  const e = d.event;
  const first = d.name.trim().split(/\s+/)[0];
  const free = d.totalCents === 0;
  const what = free ? spotsWord(d.quantity) : tickets(d.quantity);
  const where = [e.venue, e.address].filter(Boolean).join("<br>");

  const list: Row[] = [
    ["Event", esc(e.title)],
    ["When", `${esc(e.longDate)}, ${esc(e.time)} <span style="color:${C.muted}">(Arizona time)</span>`],
    ["Where", where ? where.split("<br>").map(esc).join("<br>") : "Details coming soon"],
    [free ? "Spots" : "Tickets", esc(what)],
    ...(d.guests.length
      ? ([["Coming with you", d.guests.map(esc).join("<br>")]] as Row[])
      : []),
    ...(d.discount
      ? ([
          [
            "Discount",
            `${esc(d.discount.code)} &middot; &minus;${centsLabel(d.discount.cents)}`,
          ],
        ] as Row[])
      : []),
    free
      ? ["Price", "Free"]
      : [
          "Paid",
          `${centsLabel(d.totalCents)}${d.receiptUrl ? ` &middot; <a href="${esc(d.receiptUrl)}" style="color:${C.green}">Receipt</a>` : ""}`,
        ],
  ];

  const body = [
    p(
      `Hi ${esc(first)}, you're in! ${free ? "Your spot is saved." : "Here are your tickets."} Show this email at the door if you're asked.`,
    ),
    testLine(d),
    rows(list),
    h2("Questions?"),
    p(
      `Text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a> (texts only).`,
    ),
    free ? "" : p(esc(business().ticketPolicy), true),
    p(`See you there,<br>Dionna`),
  ].join("");

  const text = [
    `Hi ${first}, you're in!`,
    d.testMode ? "TEST MODE: paid with a Square test card." : "",
    "",
    `Event: ${e.title}`,
    `When: ${e.longDate}, ${e.time} (Arizona time)`,
    `Where: ${[e.venue, e.address].filter(Boolean).join(", ") || "Details coming soon"}`,
    `${free ? "Spots" : "Tickets"}: ${what}`,
    d.guests.length ? `Coming with you: ${d.guests.join(", ")}` : "",
    d.discount
      ? `Discount (${d.discount.code}): −${centsLabel(d.discount.cents)}`
      : "",
    free ? "Price: Free" : `Paid: ${centsLabel(d.totalCents)}${d.receiptUrl ? ` (receipt: ${d.receiptUrl})` : ""}`,
    "",
    `Questions? Text Dionna at ${business().phone}.`,
    free ? "" : business().ticketPolicy,
    "",
    "See you there,",
    "Dionna",
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

  return {
    to: d.email,
    subject: `${d.testMode ? "[Test] " : ""}You're in: ${e.title}, ${e.longDate}`,
    html: layout(
      `You're in, ${first}.`,
      body,
      clientFooter(),
      emailLogo(d.origin),
    ),
    text,
    replyTo: business().email,
  };
}

export function ownerTicketEmail(d: TicketEmailData, to: string): Email {
  const e = d.event;
  const free = d.totalCents === 0;
  const list: Row[] = [
    ["Event", esc(e.title)],
    ["When", `${esc(e.longDate)}, ${esc(e.time)}`],
    ["Who", esc(d.name)],
    [
      "Contact",
      `<a href="mailto:${esc(d.email)}" style="color:${C.green}">${esc(d.email)}</a><br>${esc(d.phone)}`,
    ],
    [free ? "Spots" : "Tickets", String(d.quantity)],
    ...(d.guests.length
      ? ([["Guests", d.guests.map(esc).join("<br>")]] as Row[])
      : []),
    ...(d.discount
      ? ([
          [
            "Discount",
            `${esc(d.discount.code)} &middot; &minus;${centsLabel(d.discount.cents)}`,
          ],
        ] as Row[])
      : []),
    [
      "Paid",
      free
        ? "Free"
        : `${centsLabel(d.totalCents)}${d.testMode ? " (test card)" : ""}`,
    ],
    ...(d.paymentId ? ([["Square payment", esc(d.paymentId)]] as Row[]) : []),
    ["Spots taken", `${d.sold} of ${d.spots}`],
  ];
  const body = [
    testLine(d),
    rows(list),
    p(
      `<a href="${esc(d.origin)}/admin/events" style="color:${C.green}">See everyone coming in your admin</a>`,
    ),
  ].join("");
  const text = [
    d.testMode ? "TEST MODE: paid with a Square test card." : "",
    `${e.title} · ${e.longDate}, ${e.time}`,
    `${d.name} · ${d.email} · ${d.phone}`,
    `${free ? "Spots" : "Tickets"}: ${d.quantity} · ${free ? "Free" : centsLabel(d.totalCents)}`,
    d.guests.length ? `Guests: ${d.guests.join(", ")}` : "",
    `Spots taken: ${d.sold} of ${d.spots}`,
    `${d.origin}/admin/events`,
  ]
    .filter(Boolean)
    .join("\n");
  return {
    to,
    subject: `${d.testMode ? "[Test] " : ""}${free ? "New sign-up" : "Tickets sold"}: ${d.quantity} for ${e.title}`,
    html: layout(
      `${free ? "New sign-up" : "Tickets sold"}: ${e.title}`,
      body,
      "Sent by your website when someone gets tickets.",
    ),
    text,
    replyTo: d.email,
  };
}
