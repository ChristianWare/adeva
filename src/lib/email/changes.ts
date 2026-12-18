import "server-only";
import type { Session } from "@/lib/bookingConfig";
import { formatDate, formatTime } from "@/lib/bookingTimes";
import type { Venue } from "@/lib/venue";
import {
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
  whereHtml,
  whereText,
  type Row,
  type FormLink,
} from "./booking";
import type { Email } from "./send";
import { site as business } from "@/lib/siteSettings";
import { sitePolicyFor } from "@/lib/siteInfo";

/** The emails a client gets when Dionna changes their booking in the
 *  admin: moved to a new time, cancelled, back on after a cancel, and
 *  paid up after the visit. Same look as the confirmation. */

export type ChangeEmailData = {
  session: Session;
  day: string;
  time: number;
  location: "studio" | "zoom";
  name: string;
  email: string;
  child: { name: string } | null;
  price: number;
  /** What was paid when booking (deposit, or in full for Zoom). */
  paid: number;
  testMode: boolean;
  origin: string;
  /** Dionna's own words for this email, if she wrote any. */
  message: string;
  /** The full address of this booking's receipt page. */
  receipt?: string;
  /** Dollars just refunded to their card (a cancel). */
  refunded?: number;
  /** The file names of the PDFs sent with the email. */
  attached?: string[];
  /** A link to fill in the intake form, when it isn't on file. */
  formLink?: FormLink;
  /** The studio address and Zoom details (Settings > Studio & Zoom). */
  venue?: Venue;
};

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const firstOf = (name: string) => name.trim().split(/\s+/)[0];
const arizona = `<span style="color:${C.muted}">(Arizona time)</span>`;
const tag = (d: ChangeEmailData) => (d.testMode ? "[Test] " : "");

/** The live site, for links (a link to this computer wouldn't open). */
const siteOf = (origin: string) =>
  emailPhoto(origin).replace(/\/email\/.*$/, "");

/** Dionna's note, set apart, when she wrote one. */
function note(d: ChangeEmailData) {
  const text = d.message.trim();
  if (!text) return "";
  return `<div style="margin:18px 0 8px;padding:14px 16px;border-left:3px solid ${C.green};background:${C.page};border-radius:8px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted}">A note from Dionna</p>
<p style="margin:0;font-size:15px;line-height:1.6;color:${C.text}">${esc(text).replace(/\n/g, "<br>")}</p>
</div>`;
}

/** The payment rows, as on the confirmation. */
function paymentRows(d: ChangeEmailData): Row[] {
  const atVisit = d.price - d.paid;
  return [
    ...(d.paid > 0
      ? ([
          [d.paid >= d.price ? "Paid in full" : "Deposit paid", money(d.paid)],
        ] as Row[])
      : []),
    ...(atVisit > 0
      ? ([
          [
            "At your visit",
            `${money(atVisit)} by card, cash, Zelle or HSA/FSA card`,
          ],
        ] as Row[])
      : []),
  ];
}

const changeTime = (d: ChangeEmailData) =>
  h2("Need to change your time?") +
  p(
    `Text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a> (texts only) at least 24 hours ahead.`,
  ) +
  p(esc(sitePolicyFor(business(), d.paid, d.price)), true);

const testLine = (d: ChangeEmailData) =>
  d.testMode
    ? p(`<strong>Test mode.</strong> This is a test booking.`, true)
    : "";

/** Plain-text version: the lines given, with no runs of blank lines. */
const plain = (lines: string[]) =>
  lines.filter((line, i, all) => line !== "" || all[i - 1] !== "").join("\n");


/* ---------- Moved to a new time ---------- */

export function movedEmail(
  d: ChangeEmailData,
  from: { day: string; time: number },
): Email {
  const first = firstOf(d.name);
  const list: Row[] = [
    ["Session", esc(sessionName(d.session))],
    ...(d.child ? ([["For", esc(d.child.name)]] as Row[]) : []),
    ["New time", `<strong>${esc(whenOf(d))}</strong> ${arizona}`],
    [
      "Was",
      `<span style="color:${C.muted};text-decoration:line-through">${esc(whenOf(from))}</span>`,
    ],
    ["Length", esc(d.session.lengthLabel)],
    ["Where", whereHtml(d)],
    ...paymentRows(d),
  ];
  const body = [
    p(
      `Hi ${esc(first)}, your session has moved to a new time. Here are your updated details.`,
    ),
    testLine(d),
    note(d),
    rows(list),
    d.paid > 0
      ? p(
          `Your ${d.paid >= d.price ? "payment" : "deposit"} carries over to the new time.`,
          true,
        )
      : "",
    changeTime(d),
    p(`See you soon,<br>Dionna`),
  ].join("");
  const text = plain([
    `Hi ${first}, your session has moved to a new time.`,
    d.message.trim() ? `\nA note from Dionna: ${d.message.trim()}\n` : "",
    `Session: ${sessionName(d.session)}`,
    d.child ? `For: ${d.child.name}` : "",
    `New time: ${whenOf(d)} (Arizona time)`,
    `Was: ${whenOf(from)}`,
    `Length: ${d.session.lengthLabel}`,
    `Where: ${whereText(d)}`,
    d.paid > 0
      ? `Your ${d.paid >= d.price ? "payment" : "deposit"} carries over to the new time.`
      : "",
    "",
    `Need to change your time? Text Dionna at ${business().phone} at least 24 hours ahead.`,
    sitePolicyFor(business(), d.paid, d.price),
    "",
    "See you soon,",
    "Dionna",
  ]);
  return {
    to: d.email,
    subject: `${tag(d)}New time: ${d.session.group}, ${formatDate(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      `Your session has moved, ${first}.`,
      body,
      clientFooter(),
      emailPhoto(d.origin),
    ),
    text,
    replyTo: business().email,
  };
}

/* ---------- Cancelled ---------- */

export function cancelledEmail(d: ChangeEmailData): Email {
  const first = firstOf(d.name);
  const site = siteOf(d.origin);
  const list: Row[] = [
    ["Session", esc(sessionName(d.session))],
    ...(d.child ? ([["For", esc(d.child.name)]] as Row[]) : []),
    [
      "Was",
      `<span style="color:${C.muted};text-decoration:line-through">${esc(whenOf(d))}</span>`,
    ],
  ];
  const paidWord = d.paid >= d.price ? "payment" : "deposit";
  const body = [
    p(
      `Hi ${esc(first)}, your session on ${esc(formatDate(d.day, true))} at ${esc(formatTime(d.time))} has been cancelled.`,
    ),
    testLine(d),
    note(d),
    rows(list),
    d.refunded
      ? p(
          `<strong>A refund of ${money(d.refunded)} is on its way to your card.</strong> It can take a few business days to show.`,
        )
      : "",
    h2("Questions?"),
    p(
      `Text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a> (texts only)${d.paid > 0 ? `, including about your ${paidWord}` : ""}.`,
    ),
    p(
      `Whenever you're ready, you can <a href="${esc(site)}/book" style="color:${C.green}">book a new time online</a>.`,
    ),
    p(`Take care,<br>Dionna`),
  ].join("");
  const text = plain([
    `Hi ${first}, your session on ${formatDate(d.day, true)} at ${formatTime(d.time)} has been cancelled.`,
    d.message.trim() ? `\nA note from Dionna: ${d.message.trim()}\n` : "",
    `Session: ${sessionName(d.session)}`,
    d.child ? `For: ${d.child.name}` : "",
    d.refunded
      ? `A refund of ${money(d.refunded)} is on its way to your card. It can take a few business days to show.`
      : "",
    "",
    `Questions? Text Dionna at ${business().phone}${d.paid > 0 ? `, including about your ${paidWord}` : ""}.`,
    `Book a new time: ${site}/book`,
    "",
    "Take care,",
    "Dionna",
  ]);
  return {
    to: d.email,
    subject: `${tag(d)}Cancelled: ${d.session.group}, ${formatDate(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      "Your session is cancelled.",
      body,
      clientFooter(),
      emailPhoto(d.origin),
    ),
    text,
    replyTo: business().email,
  };
}

/* ---------- Back on after a cancel ---------- */

export function restoredEmail(d: ChangeEmailData): Email {
  const first = firstOf(d.name);
  const list: Row[] = [
    ["Session", esc(sessionName(d.session))],
    ...(d.child ? ([["For", esc(d.child.name)]] as Row[]) : []),
    ["When", `${esc(whenOf(d))} ${arizona}`],
    ["Length", esc(d.session.lengthLabel)],
    ["Where", whereHtml(d)],
    ...paymentRows(d),
  ];
  const body = [
    p(
      `Hi ${esc(first)}, good news: your session is back on the calendar. Here are your details.`,
    ),
    testLine(d),
    note(d),
    rows(list),
    d.session.note ? h2("Before you come") + p(esc(d.session.note)) : "",
    changeTime(d),
    p(`See you soon,<br>Dionna`),
  ].join("");
  const text = plain([
    `Hi ${first}, good news: your session is back on the calendar.`,
    d.message.trim() ? `\nA note from Dionna: ${d.message.trim()}\n` : "",
    `Session: ${sessionName(d.session)}`,
    d.child ? `For: ${d.child.name}` : "",
    `When: ${whenOf(d)} (Arizona time)`,
    `Length: ${d.session.lengthLabel}`,
    `Where: ${whereText(d)}`,
    "",
    d.session.note ? `Before you come: ${d.session.note}` : "",
    `Need to change your time? Text Dionna at ${business().phone} at least 24 hours ahead.`,
    sitePolicyFor(business(), d.paid, d.price),
    "",
    "See you soon,",
    "Dionna",
  ]);
  return {
    to: d.email,
    subject: `${tag(d)}You're booked again: ${d.session.group}, ${formatDate(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      `You're back on, ${first}.`,
      body,
      clientFooter(),
      emailPhoto(d.origin),
    ),
    text,
    replyTo: business().email,
  };
}
