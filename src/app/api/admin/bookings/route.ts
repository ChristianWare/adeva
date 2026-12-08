import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { adminBookings } from "@/lib/bookings";
import { dbConfigured } from "@/lib/db";

/** The bookings made on the website, for every admin page. Health
 *  details only go to the owner. */
export async function GET() {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return json({ bookings: [], clients: [] });
    return json(await adminBookings(me.role === "owner"));
  } catch (error) {
    console.error("[admin bookings]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
