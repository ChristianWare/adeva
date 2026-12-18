import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { isRange, type AnalyticsReply } from "@/lib/analytics";
import { todayAZ } from "@/lib/bookingTimes";
import {
  analyticsFor,
  liveVisitors,
  plausibleConfigured,
  plausibleSite,
} from "@/lib/plausible";

/** The website's traffic, from Plausible, for the admin's Analytics page.
 *  ?range= today, yesterday, 7d, 30d, month or 12mo. Anyone signed in. */
export async function GET(request: Request) {
  try {
    await connection();
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    const site = plausibleSite();
    if (!plausibleConfigured()) {
      return json({ configured: false, site } satisfies AnalyticsReply);
    }
    const asked = new URL(request.url).searchParams.get("range") ?? "30d";
    const range = isRange(asked) ? asked : "30d";
    const [data, live] = await Promise.all([
      analyticsFor(range, todayAZ()),
      liveVisitors(),
    ]);
    return json({
      configured: true,
      site,
      live,
      data,
    } satisfies AnalyticsReply);
  } catch (error) {
    console.error("[admin analytics]", error);
    return fail(503, "Plausible couldn't be reached. Please try again.");
  }
}
