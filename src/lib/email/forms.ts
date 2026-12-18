import "server-only";
import type { Session } from "@/lib/bookingConfig";
import { formatDate, formatTime } from "@/lib/bookingTimes";
import { FORM_NAME, FORM_VALID_DAYS } from "@/lib/consent";
import {
  attachedText,
  C,
  clientFooter,
  emailLogo,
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

/** Emails about Dionna's Intake, Consent & Release form: the client's
 *  signed copy, and a note to Dionna when a client signs one from a link.
 *  (The link to fill it in comes in their confirmation and reminders.) */

const firstOf = (name: string) => name.trim().split(/\s+/)[0];

const plain = (lines: string[]) =>
  lines.filter((line, i, all) => line !== "" || all[i - 1] !== "").join("\n");

export type FormBooking = { session: Session; day: string; time: number };

const whenOf = (b: FormBooking) =>
  `${formatDate(b.day, true)} at ${formatTime(b.time)}`;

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
      emailLogo(d.origin),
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
