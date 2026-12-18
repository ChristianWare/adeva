import "server-only";
import { isTestEnv, sessionById } from "@/lib/bookingConfig";
import { intakeProblem } from "@/lib/bookingRequest";
import { asChild, readIntake } from "@/lib/bookings";
import { db } from "@/lib/db";
import {
  formLinkEmail,
  formSignedEmail,
  ownerFormEmail,
  type FormBooking,
} from "@/lib/email/forms";
import { sendEmail } from "@/lib/email/send";
import {
  formPath,
  formState,
  asStoredIntake,
  paperIntake,
  stampIntake,
  type FormState,
  type SignedFrom,
} from "@/lib/intake";
import { formAttachment } from "@/lib/pdf/render";
import { primeSite } from "@/lib/siteSettings";

/** The form link: what its page shows, signing from it, and sending it
 *  (Dionna, from a booking or a client). */

/** The booking a link was sent for, when it's this client's. */
async function bookingFor(clientId: string, bookingId: string | null) {
  if (!bookingId) return null;
  const b = await db.booking.findUnique({ where: { id: bookingId } });
  return b && b.clientId === clientId && !b.deletedAt ? b : null;
}

/** Their next booking, for a link sent from the client page. */
async function nextBooking(clientId: string) {
  return db.booking.findFirst({
    where: { clientId, status: "confirmed", deletedAt: null },
    orderBy: [{ day: "asc" }, { start: "asc" }],
  });
}

const summary = (
  b: { sessionId: string; day: string; start: number } | null,
): FormBooking | null => {
  const session = b ? sessionById(b.sessionId) : null;
  return b && session ? { session, day: b.day, time: b.start } : null;
};

export type FormPage = {
  name: string;
  email: string;
  state: FormState;
  signedAt: string | null;
  booking: {
    session: string;
    day: string;
    time: number;
    biomagnetic: boolean;
    child: string | null;
  } | null;
};

export async function loadFormPage(
  clientId: string,
  bookingId: string | null,
): Promise<FormPage | null> {
  const c = await db.client.findUnique({ where: { id: clientId } });
  if (!c) return null;
  const b =
    (await bookingFor(clientId, bookingId)) ?? (await nextBooking(c.id));
  const session = b ? sessionById(b.sessionId) : null;
  const child = b ? asChild(b.child) : null;
  const f = formState(c);
  return {
    name: c.name,
    email: c.email ?? "",
    state: f.state,
    signedAt: f.signedAt?.toISOString() ?? null,
    booking:
      b && session
        ? {
            session: `${session.group}: ${session.name}`,
            day: b.day,
            time: b.start,
            biomagnetic: Boolean(session.biomagnetic),
            child: child?.name ?? null,
          }
        : null,
  };
}

type Result = { ok: true } | { ok: false; status: number; error: string };

/** Saves a form signed from a link, and emails the client their copy
 *  (as a PDF) and Dionna a note. */
export async function signFromLink(p: {
  clientId: string;
  bookingId: string | null;
  form: unknown;
  origin: string;
  from: SignedFrom;
}): Promise<Result> {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const c = await db.client.findUnique({ where: { id: p.clientId } });
  if (!c) return { ok: false, status: 404, error: "This link isn't working." };
  const raw =
    p.form && typeof p.form === "object"
      ? (p.form as Record<string, unknown>)
      : null;
  const form = raw ? readIntake(raw) : null;
  const problem = intakeProblem(form, c.name);
  if (problem || !form) return { ok: false, status: 400, error: problem };

  const now = new Date();
  await db.client.update({
    where: { id: c.id },
    data: {
      intake: stampIntake(form, "link", p.from, now),
      intakeSignedAt: now,
    },
  });

  const b = (await bookingFor(c.id, p.bookingId)) ?? (await nextBooking(c.id));
  const booking = summary(b);
  if (c.email) {
    const pdf = await formAttachment(c.id);
    await sendEmail({
      ...formSignedEmail({
        name: c.name,
        email: c.email,
        origin: p.origin,
        booking,
        attached: pdf ? [pdf.filename] : undefined,
      }),
      attachments: pdf ? [pdf] : undefined,
    });
  }
  const alertTo = process.env.BOOKING_ALERT_TO?.trim();
  if (alertTo) {
    await sendEmail(
      ownerFormEmail(
        {
          name: c.name,
          email: c.email ?? "",
          origin: p.origin,
          clientId: c.id,
          bookingId: b?.id ?? null,
          booking,
          flags: [
            ...form.conditions,
            ...(form.otherCondition ? [form.otherCondition] : []),
          ],
        },
        alertTo,
      ),
    );
  }
  return { ok: true };
}

/** Emails a client the link to fill in their form. */
export async function sendFormLink(p: {
  clientId: string;
  bookingId: string | null;
  origin: string;
  message: string;
}): Promise<Result & { emailed?: boolean }> {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  const c = await db.client.findUnique({ where: { id: p.clientId } });
  if (!c) return { ok: false, status: 404, error: "That client wasn't found." };
  if (!c.email) {
    return {
      ok: false,
      status: 400,
      error: "There's no email for this client. Copy the link and text it.",
    };
  }
  const b = (await bookingFor(c.id, p.bookingId)) ?? (await nextBooking(c.id));
  const state = formState(c).state;
  const emailed = await sendEmail(
    formLinkEmail({
      name: c.name,
      email: c.email,
      origin: p.origin,
      url: `${p.origin}${formPath(c.id, b?.id)}`,
      state: state === "valid" ? "none" : state,
      booking: summary(b),
      message: p.message,
      testMode: b ? isTestEnv(b.environment) : false,
    }),
  );
  if (!emailed) {
    return {
      ok: false,
      status: 502,
      error: "The email couldn't be sent. Copy the link and text it instead.",
    };
  }
  return { ok: true, emailed };
}

/** Dionna has the client's form on paper. */
export async function markPaper(clientId: string): Promise<Result> {
  const c = await db.client.findUnique({ where: { id: clientId } });
  if (!c) return { ok: false, status: 404, error: "That client wasn't found." };
  const now = new Date();
  await db.client.update({
    where: { id: c.id },
    data: {
      intake: paperIntake(asStoredIntake(c.intake), now) as object,
      intakeSignedAt: now,
    },
  });
  return { ok: true };
}
