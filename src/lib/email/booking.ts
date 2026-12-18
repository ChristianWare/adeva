import "server-only";
import type { Session } from "@/lib/bookingConfig";
import type { IntakeForm } from "@/lib/bookingRequest";
import { formatDate, formatTime } from "@/lib/bookingTimes";
import { formAskReason, type FormState } from "@/lib/intake";
import type { Venue } from "@/lib/venue";
import type { Email } from "./send";
import { site as business } from "@/lib/siteSettings";
import { linesOf, sitePolicyFor } from "@/lib/siteInfo";

/** The two emails sent when someone books: their confirmation, and the
 *  alert to Dionna. Plain, warm and short, in the site's colours. */

export type BookingEmailData = {
  id: string;
  session: Session;
  day: string;
  time: number;
  location: "studio" | "zoom";
  name: string;
  email: string;
  phone: string;
  child: { name: string; dob: string } | null;
  firstVisit: boolean;
  /** The price after any discount code. */
  price: number;
  paid: number;
  /** A discount code used, and the dollars it took off. */
  discount?: { code: string; amount: number };
  receiptUrl: string | null;
  paymentId: string;
  testMode: boolean;
  intake: IntakeForm | null;
  notes: string;
  /** The site's address, for the link to the booking in the admin. */
  origin: string;
  /** A link to pay online, when Dionna added the booking with one. */
  payLink?: { url: string; amount: number; label: string };
  /** The studio address and Zoom details (Settings > Studio & Zoom). */
  venue?: Venue;
  /** A link to fill in the intake form, when it isn't on file. */
  formLink?: FormLink;
  /** The file names of the PDFs sent with the email. */
  attached?: string[];
};

/** The link to Dionna's Intake, Consent & Release form, and why it's
 *  asked for. */
export type FormLink = { url: string; state: FormState };

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

export const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const C = {
  page: "#f3eade",
  card: "#fefdf9",
  text: "#0f0f11",
  muted: "#7a685d",
  brown: "#633b2c",
  green: "#24442f",
  line: "#eee6dd",
};

export type Row = [label: string, value: string];

/** Label and value rows. Values are HTML already escaped by the caller. */
export function rows(list: Row[]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 4px">${list
    .map(
      ([label, value]) =>
        `<tr><td style="padding:10px 0;border-top:1px solid ${C.line};color:${C.muted};font-size:13px;width:38%;vertical-align:top">${esc(label)}</td><td style="padding:10px 0;border-top:1px solid ${C.line};color:${C.text};font-size:14px;vertical-align:top">${value}</td></tr>`,
    )
    .join("")}</table>`;
}

/** A big, tappable button (a table, so Outlook draws it too). */
export const button = (url: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 10px"><tr><td style="border-radius:99px;background:${C.green}"><a href="${esc(url)}" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#eee6dd;text-decoration:none;border-radius:99px">${esc(label)}</a></td></tr></table>`;

export const h2 = (text: string) =>
  `<h2 style="margin:28px 0 6px;font-family:Georgia,serif;font-weight:normal;font-size:19px;color:${C.brown}">${esc(text)}</h2>`;

export const p = (html: string, muted = false) =>
  `<p style="margin:0 0 12px;font-size:15px;line-height:1.6;color:${muted ? C.muted : C.text}">${html}</p>`;

/** The footer on every email to a client, with the area from Settings. */
export const clientFooter = () =>
  `Adeva4Wellness &middot; ${esc(business().area)}. Wellness support, not medical care. Results are based on each individual.`;

/** Where the logo for emails (public/email/logo.png: the lotus over
 *  ADEVA·4·WELLNESS, drawn at 3x so it's sharp) is served from. Email
 *  apps fetch it from the web, so a link to this computer (localhost)
 *  would never load: those use the live site instead. */
export function emailLogo(origin: string) {
  const local = /\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/.test(origin);
  return `${local ? "https://adeva4wellness.com" : origin}/email/logo.png`;
}

/** The card every email sits in. With `logo` (emails to clients), the
 *  top is centred: the logo, then the title. Without it (Dionna's own
 *  alerts), the name in small letters, then the title. The logo is a
 *  picture, not SVG, so every email app shows it. */
export function layout(
  title: string,
  body: string,
  footer: string,
  logo?: string,
) {
  const align = logo ? "center" : "left";
  const top = logo
    ? `<p style="margin:0 0 24px;text-align:center"><img src="${esc(logo)}" width="260" height="104" alt="Adeva4Wellness" style="display:inline-block;width:260px;height:104px;border:0;outline:none;text-decoration:none"></p>`
    : `<p style="margin:0 0 22px;font-size:12px;letter-spacing:3px;color:${C.brown};text-align:${align}">ADEVA&middot;4&middot;WELLNESS</p>`;
  return `<!doctype html><html><body style="margin:0;padding:0;background:${C.page}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page};padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.card};border-radius:16px;padding:36px 32px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
<tr><td>
${top}
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:normal;font-size:26px;line-height:1.25;color:${C.text};text-align:${align}">${esc(title)}</h1>
${body}
</td></tr></table>
<p style="max-width:520px;margin:18px auto 0;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:${C.muted}">${footer}</p>
</td></tr></table></body></html>`;
}

/** Asks for the intake form, with a button, when it isn't on file. */
export function formSection(link?: FormLink) {
  if (!link) return "";
  const why = formAskReason(link.state);
  return (
    h2("Before your visit: your intake form") +
    p(
      `${why ? `${esc(why)} ` : "Please fill out Dionna's Intake, Consent &amp; Release form before your session. "}It takes about 5 minutes.`,
    ) +
    button(link.url, "Fill out your form")
  );
}

export const formText = (link?: FormLink) =>
  link
    ? `Before your visit, please fill out your intake form (about 5 minutes): ${link.url}`
    : "";

/** "Attached: your receipt and a copy of your signed form, as PDFs." */
export function attachedText(names?: string[]) {
  if (!names?.length) return "";
  const parts = [
    names.some((n) => /receipt/i.test(n)) ? "your receipt" : "",
    names.some((n) => /signed form/i.test(n))
      ? "a copy of your signed form"
      : "",
  ].filter(Boolean);
  if (!parts.length) return "";
  return `Attached: ${parts.join(" and ")}, as ${names.length > 1 ? "PDFs" : "a PDF"}.`;
}

export const whenOf = (d: { day: string; time: number }) =>
  `${formatDate(d.day, true)} at ${formatTime(d.time)}`;

export const sessionName = (s: Session) => `${s.group}: ${s.name}`;

const testLine = (d: BookingEmailData) =>
  d.testMode
    ? p(
        `<strong>Test mode.</strong> This booking was paid with a Square test card. No real money moved.`,
        true,
      )
    : "";

/** Vercel's settings, for an email built without Dionna's saved ones
 *  (see lib/venue.ts, which fills `venue` in). */
const envVenue = (): Venue => ({
  address: process.env.STUDIO_ADDRESS?.trim() ?? "",
  directions: process.env.STUDIO_DIRECTIONS?.trim() ?? "",
  zoomLink: process.env.ZOOM_LINK?.trim() ?? "",
  zoomId: "",
  zoomPasscode: "",
  zoomNote: "",
});

/** Where the session is, as HTML: the studio's address and directions,
 *  or the Zoom link and details, from Settings > Studio & Zoom. The
 *  studio address is only ever sent in emails to the client, never shown
 *  on the site. */
export function whereHtml(d: { location: "studio" | "zoom"; venue?: Venue }) {
  const v = d.venue ?? envVenue();
  const muted = (text: string) =>
    `<span style="color:${C.muted}">${esc(text).replace(/\n/g, "<br>")}</span>`;
  if (d.location === "zoom") {
    if (!v.zoomLink) {
      return "On Zoom. Dionna will send your link before your session.";
    }
    const ids = [
      v.zoomId && `Meeting ID: ${v.zoomId}`,
      v.zoomPasscode && `Passcode: ${v.zoomPasscode}`,
    ].filter(Boolean);
    return [
      `Zoom: <a href="${esc(v.zoomLink)}" style="color:${C.green}">${esc(v.zoomLink)}</a>`,
      ids.length ? esc(ids.join(" · ")) : "",
      v.zoomNote ? muted(v.zoomNote) : "",
    ]
      .filter(Boolean)
      .join("<br>");
  }
  if (!v.address) {
    return `${esc(business().area)}. Text Dionna at ${esc(business().phone)} for the full address.`;
  }
  return `${esc(v.address)}${v.directions ? `<br>${muted(v.directions)}` : ""}`;
}

/** whereHtml as plain text, a line each, for the text version. */
export const whereText = (d: Parameters<typeof whereHtml>[0]) =>
  whereHtml(d)
    .replace(/<br>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/* ---------- Before you come ---------- */

/** Dionna's preparation list applies to Biomagnetic and Fascia sessions
 *  in the studio. */
const hasPrep = (d: { session: Session; location: "studio" | "zoom" }) =>
  d.location === "studio" &&
  (d.session.id.startsWith("bio-") || d.session.id === "fascia");

/** The "Before you come" list, in Dionna's words from Settings: what to
 *  do, what to bring (Biomagnetic only) and what to skip. Empty when it
 *  doesn't apply. */
export function prepItems(d: {
  session: Session;
  location: "studio" | "zoom";
}) {
  if (!hasPrep(d)) return [];
  const site = business();
  const skip = linesOf(site.prepSkip);
  return [
    ...linesOf(site.prepSteps),
    ...(d.session.id.startsWith("bio-") && site.prepBring.trim()
      ? [site.prepBring.trim()]
      : []),
    ...(skip.length ? [`Skip: ${skip.join(", ")}`] : []),
  ];
}

export const bullets = (items: string[]) =>
  `<ul style="margin:0 0 12px;padding-left:20px;font-size:15px;line-height:1.7;color:${C.text}">${items
    .map((i) => `<li>${esc(i)}</li>`)
    .join("")}</ul>`;

/** "Before you come", as a heading and a list, for the emails. */
export function prepHtml(d: Parameters<typeof prepItems>[0]) {
  const items = prepItems(d);
  return items.length ? h2("Before you come") + bullets(items) : "";
}

/** The same for the text version. */
export function prepText(d: Parameters<typeof prepItems>[0]) {
  const items = prepItems(d);
  return items.length
    ? ["Before you come:", ...items.map((i) => `- ${i}`)].join("\n")
    : "";
}

/** The client's confirmation. */
/** "SPRING20 · −$35 (usually $175)", when a code was used. */
function discountRow(d: BookingEmailData): Row[] {
  return d.discount
    ? [
        [
          "Discount",
          `${esc(d.discount.code)} &middot; &minus;${money(d.discount.amount)} <span style="color:${C.muted}">(usually ${money(d.price + d.discount.amount)})</span>`,
        ],
      ]
    : [];
}

export function clientEmail(d: BookingEmailData): Email {
  const first = d.name.trim().split(/\s+/)[0];
  const atVisit = d.price - d.paid;
  const paidLabel = d.paid >= d.price ? "Paid in full" : "Deposit paid";

  const list: Row[] = [
    ["Session", esc(sessionName(d.session))],
    ...(d.child ? ([["For", esc(d.child.name)]] as Row[]) : []),
    ["When", `${esc(whenOf(d))} <span style="color:${C.muted}">(Arizona time)</span>`],
    ["Length", esc(d.session.lengthLabel)],
    ["Where", whereHtml(d)],
    ...discountRow(d),
    // Nothing paid yet (a booking Dionna added): only what's due.
    ...(d.paid > 0
      ? ([
          [
            paidLabel,
            `${money(d.paid)}${d.receiptUrl ? ` &middot; <a href="${esc(d.receiptUrl)}" style="color:${C.green}">Receipt</a>` : ""}`,
          ],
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
    // A booking Dionna added at no charge (a code says so itself).
    ...(d.price === 0 && !d.discount
      ? ([["Price", "No charge"]] as Row[])
      : []),
  ];

  const body = [
    p(`Hi ${esc(first)}, thank you for booking. Here are your details.`),
    testLine(d),
    rows(list),
    attachedText(d.attached) ? p(esc(attachedText(d.attached)), true) : "",
    d.payLink
      ? h2(`Pay your ${d.payLink.label} online`) +
        p(`It takes a minute, and HSA and FSA cards work like any card.`) +
        button(d.payLink.url, `Pay ${money(d.payLink.amount)}`)
      : "",
    formSection(d.formLink),
    prepHtml(d),
    h2("Need to change your time?"),
    p(
      `Text Dionna at <a href="${business().sms}" style="color:${C.green}">${esc(business().phone)}</a> (texts only) at least 24 hours ahead.`,
    ),
    p(esc(sitePolicyFor(business(), d.paid, d.price)), true),
    p(`See you soon,<br>Dionna`),
  ].join("");

  const text = [
    `Hi ${first}, thank you for booking.`,
    d.testMode ? "TEST MODE: paid with a Square test card." : "",
    "",
    `Session: ${sessionName(d.session)}`,
    d.child ? `For: ${d.child.name}` : "",
    `When: ${whenOf(d)} (Arizona time)`,
    `Length: ${d.session.lengthLabel}`,
    `Where: ${whereText(d)}`,
    d.paid > 0
      ? `${paidLabel}: ${money(d.paid)}${d.receiptUrl ? ` (receipt: ${d.receiptUrl})` : ""}`
      : "",
    atVisit > 0 ? `At your visit: ${money(atVisit)}` : "",
    d.discount
      ? `Discount (${d.discount.code}): −${money(d.discount.amount)}`
      : "",
    d.price === 0 && !d.discount ? "Price: No charge" : "",
    attachedText(d.attached),
    d.payLink
      ? `Pay your ${d.payLink.label} online (${money(d.payLink.amount)}): ${d.payLink.url}`
      : "",
    "",
    formText(d.formLink),
    prepText(d),
    `Need to change your time? Text Dionna at ${business().phone} at least 24 hours ahead.`,
    sitePolicyFor(business(), d.paid, d.price),
    "",
    "See you soon,",
    "Dionna",
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

  return {
    to: d.email,
    subject: `${d.testMode ? "[Test] " : ""}You're booked: ${d.session.group}, ${formatDate(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      `You're booked, ${first}.`,
      body,
      clientFooter(),
      emailLogo(d.origin),
    ),
    text,
    replyTo: business().email,
  };
}

const yesNo = (v: boolean) => (v ? "Yes" : "No");

/** The alert to Dionna, with everything she needs before the visit. */
export function ownerEmail(d: BookingEmailData, to: string): Email {
  const f = d.intake;
  const list: Row[] = [
    ["Session", esc(sessionName(d.session))],
    ["When", esc(whenOf(d))],
    ["Where", d.location === "zoom" ? "Zoom" : "Studio"],
    ["Client", esc(d.name)],
    [
      "Contact",
      `<a href="mailto:${esc(d.email)}" style="color:${C.green}">${esc(d.email)}</a><br>${esc(d.phone)}`,
    ],
    ...(d.child
      ? ([["Child", `${esc(d.child.name)}, born ${esc(d.child.dob)}`]] as Row[])
      : []),
    ["First visit", yesNo(d.firstVisit)],
    [
      "Intake form",
      f
        ? "Signed on the booking form"
        : d.formLink
          ? "Not on file yet. They were sent a link to fill it in."
          : "On file",
    ],
    ...discountRow(d),
    d.price === 0
      ? ["Price", d.discount ? "Free with the code" : "No charge"]
      : [
          d.paid >= d.price ? "Paid in full" : "Deposit paid",
          `${money(d.paid)} of ${money(d.price)}${d.testMode ? " (test card)" : ""}`,
        ],
    ...(d.paymentId ? ([["Square payment", esc(d.paymentId)]] as Row[]) : []),
  ];

  const health: string[] = [];
  if (f) {
    const flags = [
      ...f.conditions,
      ...(f.otherCondition.trim() ? [f.otherCondition.trim()] : []),
    ];
    const diagnoses = [
      ...f.diagnoses,
      ...(f.otherDiagnosis.trim() ? [f.otherDiagnosis.trim()] : []),
    ];
    const goals = f.goals.map((g) => g.trim()).filter(Boolean);
    health.push(
      h2("Intake form"),
      rows([
        [d.child ? "Parent's date of birth" : "Date of birth", esc(f.dob)],
        ...(f.occupation.trim()
          ? ([["Occupation", esc(f.occupation.trim())]] as Row[])
          : []),
        ...(f.address.trim()
          ? ([["Home address", esc(f.address.trim())]] as Row[])
          : []),
        ["Goals", goals.map(esc).join("<br>")],
        [
          "Health checklist",
          flags.length
            ? `<strong style="color:${C.brown}">${flags.map(esc).join("<br>")}</strong>`
            : "Nothing checked",
        ],
        ["Also listed", diagnoses.length ? diagnoses.map(esc).join("<br>") : "Nothing"],
        ...(f.medications?.trim()
          ? ([["Medications", esc(f.medications.trim())]] as Row[])
          : []),
        ...(f.allergies?.trim()
          ? ([["Allergies", esc(f.allergies.trim())]] as Row[])
          : []),
        [
          "Emergency contact",
          `${esc(f.emName)}${f.emRelation ? ` (${esc(f.emRelation)})` : ""}, ${esc(f.emPhone)}`,
        ],
        [
          "Photos and testimonials",
          f.photo === "yes" ? "May be used" : "Not to be used",
        ],
        ["Signed as", esc(f.signature)],
      ]),
    );
  }

  const zoomTodo =
    d.location === "zoom" && !(d.venue ?? envVenue()).zoomLink
      ? p(`<strong>To do:</strong> send them your Zoom link.`)
      : "";

  const body = [
    testLine(d),
    rows(list),
    zoomTodo,
    ...health,
    d.notes.trim() ? h2("Their note") + p(esc(d.notes.trim())) : "",
    p(
      `<a href="${esc(d.origin)}/admin/bookings/${esc(d.id)}" style="color:${C.green}">Open the booking in your admin</a>`,
    ),
  ].join("");

  const text = [
    d.testMode ? "TEST MODE: paid with a Square test card." : "",
    `${sessionName(d.session)}`,
    `${whenOf(d)} · ${d.location === "zoom" ? "Zoom" : "Studio"}`,
    `${d.name} · ${d.email} · ${d.phone}`,
    d.child ? `Child: ${d.child.name}, born ${d.child.dob}` : "",
    `First visit: ${yesNo(d.firstVisit)}`,
    d.discount
      ? `Discount: ${d.discount.code}, −${money(d.discount.amount)}`
      : "",
    d.price === 0 ? "No charge" : `Paid: ${money(d.paid)} of ${money(d.price)}`,
    f ? "Their intake form is in the HTML version of this email and in the admin." : "",
    d.notes.trim() ? `Their note: ${d.notes.trim()}` : "",
    `${d.origin}/admin/bookings/${d.id}`,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    to,
    subject: `${d.testMode ? "[Test] " : ""}New booking: ${d.name}, ${formatDate(d.day)} at ${formatTime(d.time)}`,
    html: layout(
      `New booking: ${d.name}`,
      body,
      "Sent by your website when someone books and pays.",
    ),
    text,
    replyTo: d.email,
  };
}
