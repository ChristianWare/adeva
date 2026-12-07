import { fail, json, safeEqual } from "@/lib/admin/http";
import { squareSetup } from "@/lib/square/config";
import { renewIfDue } from "@/lib/square/connection";

/** Runs once a day (see vercel.json). Square's access lasts 30 days and
 *  Square asks apps to renew it at least weekly, so this renews it once
 *  it's 6 days old. Vercel sends CRON_SECRET with the request; anyone
 *  else is turned away. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const sent = request.headers.get("authorization") ?? "";
  if (!secret) return fail(503, "CRON_SECRET is not set.");
  if (!safeEqual(sent, `Bearer ${secret}`)) return fail(401, "Unauthorized.");

  const setup = squareSetup();
  if (!setup.ready) return json({ result: "not-set-up" });

  try {
    const result = await renewIfDue(setup);
    if (result === "revoked" || result === "failed") {
      console.warn(`[square renew] ${result} (${setup.env})`);
    }
    return json({ result });
  } catch (error) {
    console.error("[square renew]", error);
    return fail(500, "The renewal job failed.");
  }
}
