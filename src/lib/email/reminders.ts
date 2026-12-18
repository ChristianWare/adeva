import "server-only";
import { formatDate, formatTime } from "@/lib/bookingTimes";
import {
  C,
  clientFooter,
  emailLogo,
  esc,
  formSection,
  formText,
  h2,
  layout,
  p,
  prepHtml,
  prepText,
  rows,
  sessionName,
  whenOf,
  whereHtml,
  whereText,
  type Row,
} from "./booking";
import type { ChangeEmailData } from "./changes";
import type { Email } from "./send";
import { site as business } from "@/lib/siteSettings";
import { sitePolicyFor } from "@/lib/siteInfo";

/** The emails sent on their own before and after a session (see
 *  lib/reminders.ts): a reminder 3 days before, another the day before,
 *  and a thank-you the day after. Same look as the confirmation. */

export type ReminderData = Omit<ChangeEmailData, "message">;

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const firstOf = (name: string) => name.trim().split(/\s+/)[0];
const arizona = `<span style="color:${C.muted}">(Arizona time)</span>`;
const tag = (d: ReminderData) => (d.testMode ? "[Test] " : "");
const site = (d: ReminderData) =>
  emailLogo(d.origin).replace(/\/email\/.*$/, "");
const text = (sms: boolean) =>
  sms
    ? `<a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a>`
    : business().phone;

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
    prepHtml(d),
    h2("Need to change your time?"),
    p(
      `Text Dionna at ${text(true)} (texts only) by ${esc(deadline(d))}${carries}.`,
    ),
    p(esc(sitePolicyFor(business(), d.paid, d.price)), true),
    p(`See you soon,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${tag(d)}Coming up: ${d.session.group}, ${formatDate(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      `Your session is coming up, ${first}.`,
      body,
      clientFooter(),
      emailLogo(d.origin),
    ),
    text: plain([
      `Hi ${first}, this is a friendly reminder that your session is coming up on ${formatDate(d.day, true)} at ${formatTime(d.time)}.`,
      "",
      ...detailText(d),
      "",
      formText(d.formLink),
      prepText(d),
      "",
      `Need to change your time? Text Dionna at ${text(false)} by ${deadline(d)}${carries}.`,
      sitePolicyFor(business(), d.paid, d.price),
      "",
      "See you soon,",
      "Dionna",
    ]),
    replyTo: business().email,
  };
}

/* ---------- The day before ---------- */

export function reminderTomorrowEmail(d: ReminderData): Email {
  const first = firstOf(d.name);
  const body = [
    p(
      `Hi ${esc(first)}, your session is tomorrow, ${esc(formatDate(d.day, true))} at ${esc(formatTime(d.time))}. Here's everything you need.`,
    ),
    d.testMode
      ? p(`<strong>Test mode.</strong> This is a test booking.`, true)
      : "",
    rows(details(d)),
    formSection(d.formLink),
    prepHtml(d),
    h2("Running late or can't make it?"),
    p(`Text Dionna at ${text(true)} (texts only).`),
    p(esc(sitePolicyFor(business(), d.paid, d.price)), true),
    p(`See you tomorrow,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${tag(d)}Tomorrow: ${d.session.group} at ${formatTime(d.time)}`,
    html: layout(
      `See you tomorrow, ${first}.`,
      body,
      clientFooter(),
      emailLogo(d.origin),
    ),
    text: plain([
      `Hi ${first}, your session is tomorrow, ${formatDate(d.day, true)} at ${formatTime(d.time)}.`,
      "",
      ...detailText(d),
      "",
      formText(d.formLink),
      prepText(d),
      `Running late or can't make it? Text Dionna at ${text(false)}.`,
      sitePolicyFor(business(), d.paid, d.price),
      "",
      "See you tomorrow,",
      "Dionna",
    ]),
    replyTo: business().email,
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
      clientFooter(),
      emailLogo(d.origin),
    ),
    text: plain([
      `Hi ${first}, thank you for coming in${d.child ? ` and bringing ${d.child.name}` : ""} for your ${d.session.group} session.`,
      "",
      `When you're ready, book your next session at ${book} or text Dionna at ${text(false)}.${next}`,
      "",
      "With gratitude,",
      "Dionna",
    ]),
    replyTo: business().email,
  };
}
