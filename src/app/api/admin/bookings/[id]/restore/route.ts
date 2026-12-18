import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { db, dbConfigured } from "@/lib/db";
import { restore } from "@/lib/deletedBookings";
import { adminView } from "@/lib/payments";
import { primeSite } from "@/lib/siteSettings";

/** Puts a booking from Bookings > Deleted back, if its time is still
 *  free. Nobody is emailed. */

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Ctx) {
  try {
    await connection();
    if (!sameOrigin(request)) return fail(403, "That request was refused.");
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
    const { id } = await params;
    // Her gap between sessions, for checking the time is still free.
    await primeSite();
    const done = await restore(id);
    if (!done.ok) return fail(done.status, done.error);
    const row = await db.booking.findUniqueOrThrow({ where: { id } });
    return json({ ok: true, booking: await adminView(row) });
  } catch (error) {
    console.error("[admin restore booking]", error);
    return fail(
      503,
      "The booking couldn't be restored right now. Please try again.",
    );
  }
}
