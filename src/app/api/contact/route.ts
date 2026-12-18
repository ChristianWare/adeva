import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { digits, isEmail } from "@/lib/bookingRequest";
import { CONTACT_TOPICS } from "@/lib/contactTopics";
import { db, dbConfigured } from "@/lib/db";
import { contactEmail } from "@/lib/email/contact";
import { sendEmail } from "@/lib/email/send";
import { primeSite } from "@/lib/siteSettings";

/** The Contact page's form: emails the message to Dionna (her alert
 *  address, or the email in Settings). A hidden field catches most bots,
 *  and each network address can send 5 messages an hour. */

const PER_HOUR = 5;

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const b = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!b) return fail(400, "Something went wrong. Please try again.");
  // Filled in only by bots, which never see that it's hidden.
  if (str(b.website, 200)) return json({ ok: true });

  const m = {
    name: str(b.name, 120),
    email: str(b.email, 200).toLowerCase(),
    phone: str(b.phone, 40),
    topic: (CONTACT_TOPICS as readonly string[]).includes(str(b.topic, 80))
      ? str(b.topic, 80)
      : "",
    message: str(b.message, 4000),
  };
  if (m.name.length < 2) return fail(400, "Please add your name.");
  if (!isEmail(m.email)) return fail(400, "Please check your email address.");
  if (m.phone && digits(m.phone).length < 10) {
    return fail(400, "Please check your phone number, or leave it empty.");
  }
  if (m.message.length < 2) return fail(400, "Please write a message.");

  try {
    if (dbConfigured()) {
      const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown";
      const key = `contact:${ip}`;
      const hourAgo = new Date(Date.now() - 3_600_000);
      const row = await db.loginThrottle.findUnique({ where: { key } });
      const count = row && row.updatedAt > hourAgo ? row.fails : 0;
      if (count >= PER_HOUR) {
        return fail(
          429,
          "Too many messages from here just now. Please text or email Dionna instead.",
        );
      }
      await db.loginThrottle.upsert({
        where: { key },
        create: { key, fails: 1 },
        update: { fails: count + 1 },
      });
    }
    const site = await primeSite();
    const to = process.env.BOOKING_ALERT_TO?.trim() || site.email;
    const sent = await sendEmail(contactEmail(m, to));
    if (!sent) {
      return fail(
        503,
        "Your message couldn't be sent just now. Please text or email Dionna instead.",
      );
    }
    return json({ ok: true });
  } catch (error) {
    console.error("[contact]", error);
    return fail(
      503,
      "Your message couldn't be sent just now. Please text or email Dionna instead.",
    );
  }
}
