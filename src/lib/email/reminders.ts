import "server-only";
import { policyFor } from "@/lib/bookingConfig";
import { formatDate, formatTime } from "@/lib/bookingTimes";
import { CONTACT } from "@/lib/contact";
import { PREP } from "@/lib/serviceContent";
import {
  C,
  CLIENT_FOOTER,
  emailPhoto,
  esc,
  formSection,
  formText,
  h2,
  layout,
  p,
  rows,
  sessionName,
  whenOf,
  whereHtml,
  type Row,
} from "./booking";
import type { ChangeEmailData } from "./changes";
import type { Email } from "./send";

/** The emails sent on their own before and after a session (see
 *  lib/reminders.ts): a reminder 3 days before, another the day before,
 *  and a thank-you the day after. Same look as the confirmation. */

export type ReminderData = Omit<ChangeEmailData, "message">;

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const firstOf = (name: string) => name.trim().split(/\s+/)[0];
const arizona = `<span style="color:${C.muted}">(Arizona time)</span>`;
const tag = (d: ReminderData) => (d.testMode ? "[Test] " : "");
const site = (d: ReminderData) =>
  emailPhoto(d.origin).replace(/\/email\/.*$/, "");
const text = (sms: boolean) =>
  sms
    ? `<a href="${CONTACT.sms}" style="color:${C.green}">${esc(CONTACT.phoneDisplay)}</a>`
    : CONTACT.phoneDisplay;

const isBio = (d: ReminderData) => d.session.id.startsWith("bio-");

/** Dionna's preparation list applies to Biomagnetic and Fascia sessions
 *  in the studio. */
const hasPrep = (d: ReminderData) =>
  d.location === "studio" && (isBio(d) || d.session.id === "fascia");

const BIO_ITEMS =
  "Bring up to 10 things you use every day (foods, drinks, supplements or body products)";

function prepList(d: ReminderData) {
  return [
    ...PREP.do,
    ...(isBio(d) ? [BIO_ITEMS] : []),
    `Skip: ${PREP.avoid.join(", ").toLowerCase()}`,
  ];
}

const bullets = (items: string[]) =>
  `<ul style="margin:0 0 12px;padding-left:20px;font-size:15px;line-height:1.7;color:${C.text}">${items
    .map((i) => `<li>${esc(i)}</li>`)
    .join("")}</ul>`;

const atVisit = (d: ReminderData) => d.price - d.paid;

/** The session rows the reminders share. */
function details(d: ReminderData): Row[] {
  return [
    ["Session", esc(sessionName(d.session))],
    ...(d.child ? ([["For", esc(d.child.name)]] as Row[]) : []),
    ["When", `${esc(whenOf(d))} ${arizona}`],
    ["Length", esc(d.session.lengthLabel)],
    ["Where", whereHtml(d)],
    ...(atVisit(d) > 0
      ? ([
          [
            "At your visit",
            `${money(atVisit(d))} by card, cash, Zelle or HSA/FSA card`,
          ],
        ] as Row[])
      : []),
  ];
}

const whereText = (d: ReminderData) =>
  whereHtml(d)
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&");

const plain = (lines: string[]) =>
  lines.filter((line, i, all) => line !== "" || all[i - 1] !== "").join("\n");

const detailText = (d: ReminderData) => [
  `Session: ${sessionName(d.session)}`,
  d.child ? `For: ${d.child.name}` : "",
  `When: ${whenOf(d)} (Arizona time)`,
  `Length: ${d.session.lengthLabel}`,
  `Where: ${whereText(d)}`,
  atVisit(d) > 0 ? `At your visit: ${money(atVisit(d))}` : "",
];

/** The last moment to reschedule: 24 hours before, e.g. "Tuesday at
 *  11:00 am". */
function deadline(d: ReminderData) {
  const [y, m, day] = d.day.split("-").map(Number);
  const before = new Date(Date.UTC(y, m - 1, day - 1, 12));
  const iso = before.toISOString().slice(0, 10);
  const weekday = formatDate(iso, true).split(",")[0];
  return `${weekday} at ${formatTime(d.time)}`;
}

/* ---------- 3 days before ---------- */

export function reminderSoonEmail(d: ReminderData): Email {
  const first = firstOf(d.name);
  const carries =
    d.paid > 0
      ? `, and your ${d.paid >= d.price ? "payment" : "deposit"} carries over`
      : "";
  const body = [
    p(
      `Hi ${esc(first)}, this is a friendly reminder that your session is coming up on ${esc(formatDate(d.day, true))} at ${esc(formatTime(d.time))}.`,
    ),
    d.testMode
      ? p(`<strong>Test mode.</strong> This is a test booking.`, true)
      : "",
    rows(details(d)),
    formSection(d.formLink),
    hasPrep(d) ? h2("How to prepare") + bullets(prepList(d)) : "",
    h2("Need to change your time?"),
    p(
      `Text Dionna at ${text(true)} (texts only) by ${esc(deadline(d))}${carries}.`,
    ),
    p(esc(policyFor(d.paid, d.price)), true),
    p(`See you soon,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${tag(d)}Coming up: ${d.session.group}, ${formatDate(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      `Your session is coming up, ${first}.`,
      body,
      CLIENT_FOOTER,
      emailPhoto(d.origin),
    ),
    text: plain([
      `Hi ${first}, this is a friendly reminder that your session is coming up on ${formatDate(d.day, true)} at ${formatTime(d.time)}.`,
      "",
      ...detailText(d),
      "",
      formText(d.formLink),
      hasPrep(d) ? "How to prepare:" : "",
      ...(hasPrep(d) ? prepList(d).map((i) => `- ${i}`) : []),
      "",
      `Need to change your time? Text Dionna at ${text(false)} by ${deadline(d)}${carries}.`,
      policyFor(d.paid, d.price),
      "",
      "See you soon,",
      "Dionna",
    ]),
    replyTo: CONTACT.email,
  };
}

/* ---------- The day before ---------- */

export function reminderTomorrowEmail(d: ReminderData): Email {
  const first = firstOf(d.name);
  const nudge =
    hasPrep(d) &&
    (isBio(d)
      ? "Wear comfortable cotton clothes and socks, arrive with dry hair, skip the fragrance, and bring up to 10 things you use every day."
      : "Wear comfortable cotton clothes and socks, arrive with dry hair, and skip the fragrance.");
  const body = [
    p(
      `Hi ${esc(first)}, your session is tomorrow, ${esc(formatDate(d.day, true))} at ${esc(formatTime(d.time))}. Here's everything you need.`,
    ),
    d.testMode
      ? p(`<strong>Test mode.</strong> This is a test booking.`, true)
      : "",
    rows(details(d)),
    formSection(d.formLink),
    nudge ? h2("A quick reminder") + p(esc(nudge)) : "",
    h2("Running late or can't make it?"),
    p(`Text Dionna at ${text(true)} (texts only).`),
    p(esc(policyFor(d.paid, d.price)), true),
    p(`See you tomorrow,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${tag(d)}Tomorrow: ${d.session.group} at ${formatTime(d.time)}`,
    html: layout(
      `See you tomorrow, ${first}.`,
      body,
      CLIENT_FOOTER,
      emailPhoto(d.origin),
    ),
    text: plain([
      `Hi ${first}, your session is tomorrow, ${formatDate(d.day, true)} at ${formatTime(d.time)}.`,
      "",
      ...detailText(d),
      "",
      formText(d.formLink),
      nudge || "",
      `Running late or can't make it? Text Dionna at ${text(false)}.`,
      policyFor(d.paid, d.price),
      "",
      "See you tomorrow,",
      "Dionna",
    ]),
    replyTo: CONTACT.email,
  };
}

/* ---------- The day after ---------- */

export function thankYouEmail(d: ReminderData): Email {
  const first = firstOf(d.name);
  const who = d.child ? ` and bringing ${esc(d.child.name)}` : "";
  const next =
    d.session.id === "bio-first"
      ? " Biomagnetic follow-up sessions are open to you now."
      : "";
  const book = `${site(d)}/book`;
  const body = [
    p(
      `Hi ${esc(first)}, thank you for coming in${who} for your ${esc(d.session.group)} session.`,
    ),
    d.testMode
      ? p(`<strong>Test mode.</strong> This is a test booking.`, true)
      : "",
    h2("Your next visit"),
    p(
      `When you're ready, <a href="${esc(book)}" style="color:${C.green}">book your next session online</a> or text Dionna at ${text(true)}.${esc(next)}`,
    ),
    p(`With gratitude,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${tag(d)}Thank you for coming in, ${first}`,
    html: layout(
      `Thank you, ${first}.`,
      body,
      CLIENT_FOOTER,
      emailPhoto(d.origin),
    ),
    text: plain([
      `Hi ${first}, thank you for coming in${d.child ? ` and bringing ${d.child.name}` : ""} for your ${d.session.group} session.`,
      "",
      `When you're ready, book your next session at ${book} or text Dionna at ${text(false)}.${next}`,
      "",
      "With gratitude,",
      "Dionna",
    ]),
    replyTo: CONTACT.email,
  };
}
