import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { emailPreviews } from "@/lib/email/previews";
import { emailConfigured, sendEmail } from "@/lib/email/send";
import { getVenue } from "@/lib/venue";
import { primeSite } from "@/lib/siteSettings";

/** Every email the site sends, with sample details, for the admin's
 *  Emails page. POST sends one to the booking-alert address
 *  (BOOKING_ALERT_TO), to see it in a real inbox. */

/** On this computer, show Dionna's photo from here: emails point at the
 *  live site, which only has it once this is deployed. */
const forBrowser = (html: string, origin: string) =>
  /\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/.test(origin)
    ? html.replaceAll("https://adeva4wellness.com/email/", `${origin}/email/`)
    : html;

export async function GET(request: Request) {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  const origin = siteOrigin(request);
  return json({
    canSend: emailConfigured() && Boolean(process.env.BOOKING_ALERT_TO?.trim()),
    emails: emailPreviews(origin, await getVenue()).map((p) => ({
      key: p.key,
      group: p.group,
      label: p.label,
      when: p.when,
      subject: p.email.subject,
      html: forBrowser(p.email.html, origin),
      text: p.email.text,
    })),
  });
}

export async function POST(request: Request) {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");

  const to = process.env.BOOKING_ALERT_TO?.trim();
  if (!to || !emailConfigured()) {
    return fail(503, "Email isn't set up yet, so nothing can be sent.");
  }
  const body = (await request.json().catch(() => null)) as {
    key?: unknown;
  } | null;
  const preview = emailPreviews(siteOrigin(request), await getVenue()).find(
    (p) => p.key === body?.key,
  );
  if (!preview) return fail(400, "That email couldn't be found.");

  const sent = await sendEmail({
    ...preview.email,
    to,
    subject: `[Preview] ${preview.email.subject}`,
  });
  if (!sent) return fail(502, "The email couldn't be sent. Please try again.");
  return json({ sent: true });
}
