import "server-only";
import { policyFor } from "@/lib/bookingConfig";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import { CONTACT } from "@/lib/contact";
import type { PayKind } from "@/lib/payments";
import {
  button,
  C,
  CLIENT_FOOTER,
  emailPhoto,
  esc,
  h2,
  layout,
  p,
  rows,
  sessionName,
  whenOf,
  type Row,
} from "./booking";
import type { ChangeEmailData } from "./changes";
import type { Email } from "./send";

/** Emails about paying for a booking after it's made: a link to pay
 *  (sent by Dionna), the receipt once a payment is in, and an alert to
 *  Dionna when a client pays a link. */

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const firstOf = (name: string) => name.trim().split(/\s+/)[0];
const tag = (d: ChangeEmailData) => (d.testMode ? "[Test] " : "");

const WHAT: Record<PayKind, string> = {
  deposit: "deposit",
  full: "session",
  balance: "balance",
};

const plain = (lines: string[]) =>
  lines.filter((line, i, all) => line !== "" || all[i - 1] !== "").join("\n");

/** Dionna's note, set apart, when she wrote one. */
function note(d: ChangeEmailData) {
  const text = d.message.trim();
  if (!text) return "";
  return `<div style="margin:18px 0 8px;padding:14px 16px;border-left:3px solid ${C.green};background:${C.page};border-radius:8px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted}">A note from Dionna</p>
<p style="margin:0;font-size:15px;line-height:1.6;color:${C.text}">${esc(text).replace(/\n/g, "<br>")}</p>
</div>`;
}

/* ---------- A link to pay ---------- */

export function payLinkEmail(
  d: ChangeEmailData,
  link: { url: string; amount: number; kind: PayKind },
): Email {
  const first = firstOf(d.name);
  const what = WHAT[link.kind];
  const left = d.price - d.paid - link.amount;
  const list: Row[] = [
    ["Session", esc(sessionName(d.session))],
    ...(d.child ? ([["For", esc(d.child.name)]] as Row[]) : []),
    [
      "When",
      `${esc(whenOf(d))} <span style="color:${C.muted}">(Arizona time)</span>`,
    ],
    ["To pay now", `<strong>${money(link.amount)}</strong>`],
    ...(left > 0
      ? ([
          [
            "At your visit",
            `${money(left)} by card, cash, Zelle or HSA/FSA card`,
          ],
        ] as Row[])
      : []),
  ];
  const body = [
    p(
      `Hi ${esc(first)}, here's a secure link to pay your ${what} online. It takes a minute, and HSA and FSA cards work like any card.`,
    ),
    note(d),
    rows(list),
    button(link.url, `Pay ${money(link.amount)}`),
    p(
      `Or copy this into your browser: <a href="${esc(link.url)}" style="color:${C.green};word-break:break-all">${esc(link.url)}</a>`,
      true,
    ),
    h2("Questions?"),
    p(
      `Text Dionna at <a href="${CONTACT.sms}" style="color:${C.green}">${esc(CONTACT.phoneDisplay)}</a> (texts only).`,
    ),
    p(`See you soon,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${tag(d)}Pay your ${what}: ${d.session.group}, ${formatDay(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      `Your ${what === "session" ? "payment" : what} link, ${first}.`,
      body,
      CLIENT_FOOTER,
      emailPhoto(d.origin),
    ),
    text: plain([
      `Hi ${first}, here's a secure link to pay your ${what} online: ${link.url}`,
      d.message.trim() ? `\nA note from Dionna: ${d.message.trim()}\n` : "",
      `Session: ${sessionName(d.session)}`,
      d.child ? `For: ${d.child.name}` : "",
      `When: ${whenOf(d)} (Arizona time)`,
      `To pay now: ${money(link.amount)}`,
      left > 0 ? `At your visit: ${money(left)}` : "",
      "",
      `Questions? Text Dionna at ${CONTACT.phoneDisplay}.`,
      "",
      "See you soon,",
      "Dionna",
    ]),
    replyTo: CONTACT.email,
  };
}

/* ---------- Payment received ---------- */

export function paymentReceivedEmail(
  d: ChangeEmailData,
  pay: { amount: number; kind: PayKind; receiptUrl: string | null },
): Email {
  const first = firstOf(d.name);
  const totalPaid =
    pay.kind === "balance" ? d.price : Math.min(d.price, d.paid);
  const left = d.price - totalPaid;
  const list: Row[] = [
    ["Session", esc(sessionName(d.session))],
    ...(d.child ? ([["For", esc(d.child.name)]] as Row[]) : []),
    [
      "When",
      `${esc(whenOf(d))} <span style="color:${C.muted}">(Arizona time)</span>`,
    ],
    [
      "Paid now",
      `${money(pay.amount)} &middot; Card${pay.receiptUrl ? ` &middot; <a href="${esc(pay.receiptUrl)}" style="color:${C.green}">Square receipt</a>` : ""}`,
    ],
    ["Total paid", `<strong>${money(totalPaid)}</strong> of ${money(d.price)}`],
    ...(left > 0
      ? ([
          [
            "At your visit",
            `${money(left)} by card, cash, Zelle or HSA/FSA card`,
          ],
        ] as Row[])
      : []),
  ];
  const body = [
    p(
      `Hi ${esc(first)}, thank you! Your ${WHAT[pay.kind] === "session" ? "payment" : WHAT[pay.kind]} of ${money(pay.amount)} is in.${left === 0 ? " You're all paid up for this session." : ""}`,
    ),
    d.testMode
      ? p(
          `<strong>Test mode.</strong> Paid with a Square test card. No real money moved.`,
          true,
        )
      : "",
    rows(list),
    d.receipt
      ? p(
          `<a href="${esc(d.receipt)}" style="color:${C.green}">View or print your receipt</a>`,
        )
      : "",
    h2("Need to change your time?"),
    p(
      `Text Dionna at <a href="${CONTACT.sms}" style="color:${C.green}">${esc(CONTACT.phoneDisplay)}</a> (texts only) at least 24 hours ahead.`,
    ),
    p(esc(policyFor(totalPaid, d.price)), true),
    p(`With gratitude,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${tag(d)}Payment received: ${money(pay.amount)} for ${d.session.group}, ${formatDay(d.day)}`,
    html: layout(
      `Payment received, ${first}.`,
      body,
      CLIENT_FOOTER,
      emailPhoto(d.origin),
    ),
    text: plain([
      `Hi ${first}, thank you! Your payment of ${money(pay.amount)} is in.`,
      d.testMode ? "TEST MODE: paid with a Square test card." : "",
      "",
      `Session: ${sessionName(d.session)}`,
      d.child ? `For: ${d.child.name}` : "",
      `When: ${whenOf(d)} (Arizona time)`,
      `Paid now: ${money(pay.amount)} (card)`,
      `Total paid: ${money(totalPaid)} of ${money(d.price)}`,
      left > 0 ? `At your visit: ${money(left)}` : "",
      d.receipt ? `Your receipt: ${d.receipt}` : "",
      "",
      policyFor(totalPaid, d.price),
      "",
      "With gratitude,",
      "Dionna",
    ]),
    replyTo: CONTACT.email,
  };
}

/* ---------- To Dionna ---------- */

export function ownerPaymentEmail(
  d: ChangeEmailData,
  to: string,
  pay: { amount: number; kind: PayKind; bookingId: string },
): Email {
  const list: Row[] = [
    ["Client", esc(d.name)],
    [
      "Paid",
      `${money(pay.amount)} (${WHAT[pay.kind] === "session" ? "paid in full" : WHAT[pay.kind]})${d.testMode ? " · test card" : ""}`,
    ],
    ["Session", esc(sessionName(d.session))],
    ["When", esc(whenOf(d))],
  ];
  const url = `${d.origin}/admin/bookings/${pay.bookingId}`;
  return {
    to,
    subject: `${tag(d)}Payment received: ${d.name} paid ${money(pay.amount)}`,
    html: layout(
      `${d.name} paid ${money(pay.amount)}`,
      [
        p("They paid the link you sent."),
        rows(list),
        p(
          `<a href="${esc(url)}" style="color:${C.green}">Open the booking in your admin</a>`,
        ),
      ].join(""),
      "Sent by your website when a client pays a link.",
    ),
    text: `${d.name} paid ${money(pay.amount)} for ${sessionName(d.session)}, ${whenOf(d)}.\n${url}`,
    replyTo: d.email,
  };
}
