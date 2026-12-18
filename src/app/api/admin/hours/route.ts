import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { readHours } from "@/lib/hours";
import { freshSite, saveHours, SITE_TAG } from "@/lib/siteSettings";
import { readTimeOff } from "@/lib/timeOff";
import { record } from "@/lib/history";

/** Dionna's studio hours and time off (Hours & time off). Saving the
 *  hours updates online booking and every page that says them. Anyone
 *  signed in can see them; only the owner can change them. */

const DB_DOWN = "The admin can't reach its database right now.";

export async function GET() {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  const [{ hours }, timeOff] = await Promise.all([freshSite(), readTimeOff()]);
  return json({ hours, timeOff });
}

export async function PUT(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can change this.");
  if (!dbConfigured()) return fail(503, DB_DOWN);
  const read = readHours(await request.json().catch(() => null));
  if (!read.ok) return fail(400, read.error);
  try {
    const { hours } = await saveHours(read.hours);
    revalidateTag(SITE_TAG, { expire: 0 });
    await record(me, {
      area: "settings",
      targetId: "hours",
      label: "Hours",
      action: "Changed the studio hours",
    });
    return json({ hours });
  } catch (error) {
    console.error("[hours]", error);
    return fail(503, DB_DOWN);
  }
}
