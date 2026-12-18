import "server-only";
import { formatDate, formatTime } from "@/lib/bookingTimes";
import type { PayKind } from "@/lib/payments";
import {
  attachedText,
  button,
  C,
  clientFooter,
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
import { site as business } from "@/lib/siteSettings";
import { sitePolicyFor } from "@/lib/siteInfo";

/** Emails about paying for a booking after it's made: a link to pay
 *  (sent by Dionna), the receipt once a payment is in, and an alert to
 *  Dionna when a client pays a link. */

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const firstOf = (name: string) => name.trim().split(/\s+/)[0];
const tag = (d: ChangeEmailData) => (d.testMode ? "[Test] " : "");

/** The live site, for links (a link to this computer wouldn't open). */
const siteOf = (origin: string) =>
  emailPhoto(origin).replace(/\/email\/.*$/, "");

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
      `Text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a> (texts only).`,
    ),
    p(`See you soon,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${tag(d)}Pay your ${what}: ${d.session.group}, ${formatDate(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      `Your ${what === "session" ? "payment" : what} link, ${first}.`,
      body,
      clientFooter(),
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
      `Questions? Text Dionna at ${business().phone}.`,
      "",
      "See you soon,",
      "Dionna",
    ]),
    replyTo: business().email,
  };
}

/* ---------- Payment received ---------- */

export type PaymentDone = {
  amount: number;
  kind: PayKind;
  /** How it was paid: "Card", or what Dionna marked (Cash, Zelle…). */
  method: string;
  /** Square's own receipt, for card payments. */
  squareReceipt: string | null;
  /** The session has already happened (or started). */
  after: boolean;
  /** The file names of the PDFs sent with the email. */
  attached?: string[];
};

/** The thank-you for any payment: a deposit, paying in full, or the
 *  balance, by card or in person. Before the visit it looks forward to
 *  seeing them; after it, it thanks them for coming in. The receipt goes
 *  with it as a PDF. */
export function paymentEmail(d: ChangeEmailData, pay: PaymentDone): Email {
  const first = firstOf(d.name);
  const totalPaid =
    pay.kind === "balance" ? d.price : Math.min(d.price, d.paid);
  const left = d.price - totalPaid;
  const when = whenOf(d);
  const what = pay.kind === "deposit" && left > 0 ? "deposit" : "payment";

  const intro = pay.after
    ? left === 0
      ? `Hi ${esc(first)}, thank you for coming in. Your payment is in, and you're all paid up for this session.`
      : `Hi ${esc(first)}, thank you for coming in. Your ${what} of ${money(pay.amount)} is in.`
    : left === 0
      ? `Hi ${esc(first)}, thank you for your ${what} of ${money(pay.amount)}. You're all paid up, and we look forward to seeing you on ${esc(when)}.`
      : `Hi ${esc(first)}, thank you for your ${what} of ${money(pay.amount)}. Your session is booked, and we look forward to seeing you on ${esc(when)}. The rest, ${money(left)}, is due at your visit.`;

  const paidLine = `${money(pay.amount)} &middot; ${esc(pay.method)}${pay.squareReceipt ? ` &middot; <a href="${esc(pay.squareReceipt)}" style="color:${C.green}">Square receipt</a>` : ""}`;
  const list: Row[] = [
    ["Session", esc(sessionName(d.session))],
    ...(d.child ? ([["For", esc(d.child.name)]] as Row[]) : []),
    [
      "When",
      `${esc(when)} <span style="color:${C.muted}">(Arizona time)</span>`,
    ],
    ["Session price", money(d.price)],
    ...(pay.kind === "balance" && d.paid > 0
      ? ([
          [d.paid >= d.price ? "Paid in full" : "Deposit paid", money(d.paid)],
        ] as Row[])
      : []),
    [
      pay.kind === "balance" && pay.after
        ? "Paid at your visit"
        : pay.kind === "balance"
          ? "Balance paid"
          : what === "deposit"
            ? "Deposit paid"
            : "Paid",
      paidLine,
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
  const attached = attachedText(pay.attached ?? d.attached);
  const site = siteOf(d.origin);

  const body = [
    p(intro),
    d.testMode
      ? p(
          `<strong>Test mode.</strong> This is a test booking. No real money moved.`,
          true,
        )
      : "",
    note(d),
    rows(list),
    attached ? p(esc(attached), true) : "",
    d.receipt
      ? p(
          `<a href="${esc(d.receipt)}" style="color:${C.green}">View your receipt online</a>`,
        )
      : "",
    pay.after
      ? h2("Your next visit") +
        p(
          `When you're ready, <a href="${esc(site)}/book" style="color:${C.green}">book online</a> or text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a>.`,
        )
      : h2("Need to change your time?") +
        p(
          `Text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a> (texts only) at least 24 hours ahead.`,
        ) +
        p(esc(sitePolicyFor(business(), totalPaid, d.price)), true),
    p(pay.after ? `With gratitude,<br>Dionna` : `See you soon,<br>Dionna`),
  ].join("");

  const text = plain([
    intro.replace(/&amp;/g, "&"),
    d.testMode ? "TEST MODE: no real money moved." : "",
    d.message.trim() ? `\nA note from Dionna: ${d.message.trim()}\n` : "",
    "",
    `Session: ${sessionName(d.session)}`,
    d.child ? `For: ${d.child.name}` : "",
    `When: ${when} (Arizona time)`,
    `Session price: ${money(d.price)}`,
    `Paid now: ${money(pay.amount)} (${pay.method})`,
    `Total paid: ${money(totalPaid)} of ${money(d.price)}`,
    left > 0 ? `At your visit: ${money(left)}` : "",
    attached,
    d.receipt ? `Your receipt online: ${d.receipt}` : "",
    "",
    pay.after
      ? `Book your next visit: ${site}/book`
      : `Need to change your time? Text Dionna at ${business().phone} at least 24 hours ahead.\n${sitePolicyFor(business(), totalPaid, d.price)}`,
    "",
    pay.after ? "With gratitude," : "See you soon,",
    "Dionna",
  ]);

  return {
    to: d.email,
    subject: `${tag(d)}Payment received: ${money(pay.amount)} for ${d.session.group}, ${formatDate(d.day)}`,
    html: layout(
      pay.after
        ? `Thank you, ${first}.`
        : `Thank you for your payment, ${first}.`,
      body,
      clientFooter(),
      emailPhoto(d.origin),
    ),
    text,
    replyTo: business().email,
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
