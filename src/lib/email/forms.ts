import "server-only";
import type { Session } from "@/lib/bookingConfig";
import { formatDate, formatTime } from "@/lib/bookingTimes";
import { FORM_NAME, FORM_VALID_DAYS } from "@/lib/consent";
import { formAskReason, type FormState } from "@/lib/intake";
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
  type Row,
} from "./booking";
import type { Email } from "./send";
import { site as business } from "@/lib/siteSettings";

/** Emails about Dionna's Intake, Consent & Release form: the link to
 *  fill it in, the client's signed copy, and a note to Dionna when a
 *  client signs one from a link. */

const firstOf = (name: string) => name.trim().split(/\s+/)[0];

const plain = (lines: string[]) =>
  lines.filter((line, i, all) => line !== "" || all[i - 1] !== "").join("\n");

export type FormBooking = { session: Session; day: string; time: number };

const whenOf = (b: FormBooking) =>
  `${formatDate(b.day, true)} at ${formatTime(b.time)}`;

/** Dionna's note, set apart, when she wrote one. */
function note(message: string) {
  const text = message.trim();
  if (!text) return "";
  return `<div style="margin:18px 0 8px;padding:14px 16px;border-left:3px solid ${C.green};background:${C.page};border-radius:8px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${C.muted}">A note from Dionna</p>
<p style="margin:0;font-size:15px;line-height:1.6;color:${C.text}">${esc(text).replace(/\n/g, "<br>")}</p>
</div>`;
}

/* ---------- The link ---------- */

export function formLinkEmail(d: {
  name: string;
  email: string;
  origin: string;
  url: string;
  state: FormState;
  booking: FormBooking | null;
  message: string;
  testMode: boolean;
}): Email {
  const first = firstOf(d.name);
  const why = formAskReason(d.state);
  const intro = `Hi ${first}, before your session please fill out Dionna's ${FORM_NAME} form. It takes about 5 minutes, and you only need to do it once a year.`;
  const list: Row[] = d.booking
    ? [
        ["Session", esc(sessionName(d.booking.session))],
        [
          "When",
          `${esc(whenOf(d.booking))} <span style="color:${C.muted}">(Arizona time)</span>`,
        ],
      ]
    : [];
  const body = [
    p(esc(intro)),
    why ? p(esc(why), true) : "",
    d.testMode
      ? p(`<strong>Test mode.</strong> This is a test booking.`, true)
      : "",
    note(d.message),
    list.length ? rows(list) : "",
    button(d.url, "Fill out your form"),
    p(
      `Questions? Text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a> (texts only).`,
    ),
    p(`See you soon,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: `${d.testMode ? "[Test] " : ""}Your intake form${d.booking ? `: ${d.booking.session.group}, ${formatDate(d.booking.day)}` : ""}`,
    html: layout(
      `Your intake form, ${first}.`,
      body,
      clientFooter(),
      emailPhoto(d.origin),
    ),
    text: plain([
      intro,
      why,
      d.message.trim() ? `\nA note from Dionna: ${d.message.trim()}\n` : "",
      d.booking ? `Session: ${sessionName(d.booking.session)}` : "",
      d.booking ? `When: ${whenOf(d.booking)} (Arizona time)` : "",
      "",
      `Fill out your form: ${d.url}`,
      "",
      `Questions? Text Dionna at ${business().phone}.`,
      "",
      "See you soon,",
      "Dionna",
    ]),
    replyTo: business().email,
  };
}

/* ---------- Their signed copy ---------- */

export function formSignedEmail(d: {
  name: string;
  email: string;
  origin: string;
  booking: FormBooking | null;
  attached?: string[];
}): Email {
  const first = firstOf(d.name);
  const years = Math.round(FORM_VALID_DAYS / 365);
  const intro = `Hi ${first}, thank you for filling out Dionna's ${FORM_NAME} form. It's on file for the next ${years === 1 ? "year" : `${years} years`}.`;
  const attached = attachedText(d.attached);
  const body = [
    p(esc(intro)),
    attached ? p(esc(attached), true) : "",
    d.booking
      ? h2("See you soon") +
        p(
          `Your session is ${esc(whenOf(d.booking))} <span style="color:${C.muted}">(Arizona time)</span>.`,
        )
      : "",
    p(
      `Anything to add or change? Text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a> (texts only).`,
    ),
    p(`With gratitude,<br>Dionna`),
  ].join("");
  return {
    to: d.email,
    subject: "Your signed intake form",
    html: layout(
      `Thank you, ${first}.`,
      body,
      clientFooter(),
      emailPhoto(d.origin),
    ),
    text: plain([
      intro,
      attached,
      d.booking ? `Your session: ${whenOf(d.booking)} (Arizona time).` : "",
      "",
      `Anything to add or change? Text Dionna at ${business().phone}.`,
      "",
      "With gratitude,",
      "Dionna",
    ]),
    replyTo: business().email,
  };
}

/* ---------- To Dionna ---------- */

export function ownerFormEmail(
  d: {
    name: string;
    email: string;
    origin: string;
    clientId: string;
    bookingId: string | null;
    booking: FormBooking | null;
    flags: string[];
  },
  to: string,
): Email {
  const url = d.bookingId
    ? `${d.origin}/admin/bookings/${d.bookingId}`
    : `${d.origin}/admin/clients/${d.clientId}`;
  const list: Row[] = [
    ["Client", esc(d.name)],
    ...(d.booking
      ? ([
          [
            "Session",
            `${esc(sessionName(d.booking.session))}<br>${esc(whenOf(d.booking))}`,
          ],
        ] as Row[])
      : []),
    [
      "Health checklist",
      d.flags.length
        ? `<strong style="color:${C.brown}">${d.flags.map(esc).join("<br>")}</strong>`
        : "Nothing checked",
    ],
  ];
  return {
    to,
    subject: `Intake form signed: ${d.name}`,
    html: layout(
      `${d.name} signed their intake form`,
      [
        p("They filled it in from the link in their email."),
        rows(list),
        p(
          `<a href="${esc(url)}" style="color:${C.green}">Open it in your admin</a>`,
        ),
      ].join(""),
      "Sent by your website when a client signs their form from a link.",
    ),
    text: plain([
      `${d.name} signed their intake form.`,
      d.flags.length ? `Health checklist: ${d.flags.join(", ")}` : "",
      url,
    ]),
    replyTo: d.email,
  };
}
