import { fail, json, safeEqual } from "@/lib/admin/http";
import { dbConfigured } from "@/lib/db";
import { runReminders } from "@/lib/reminders";
import { siteUrl } from "@/lib/siteUrl";

/** Runs once a day, about 9am Arizona time (see vercel.json): sends the
 *  3-day and day-before reminders and the day-after thank-yous. Vercel
 *  sends CRON_SECRET with the request; anyone else is turned away. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const sent = request.headers.get("authorization") ?? "";
  if (!secret) return fail(503, "CRON_SECRET is not set.");
  if (!safeEqual(sent, `Bearer ${secret}`)) return fail(401, "Unauthorized.");
  if (!dbConfigured()) return json({ result: "no-database" });

  try {
    const result = await runReminders(siteUrl().origin);
    if (result.failed > 0) {
      console.warn(`[reminders] ${result.failed} email(s) not sent`);
    }
    return json(result);
  } catch (error) {
    console.error("[reminders]", error);
    return fail(500, "The reminders job failed.");
  }
}
