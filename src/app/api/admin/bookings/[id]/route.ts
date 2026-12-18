import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { changeBooking, readChange } from "@/lib/bookingChanges";
import { deleteForever, softDelete } from "@/lib/deletedBookings";
import { adminView } from "@/lib/payments";
import { db, dbConfigured } from "@/lib/db";

/** One change to a saved booking: cancel, restore, done, no-show,
 *  reschedule, balance paid, health flags reviewed or a private note.
 *  The client can be emailed about the ones that affect them. DELETE
 *  removes the booking for good. */

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  try {
    await connection();
    if (!sameOrigin(request)) return fail(403, "That request was refused.");
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return fail(503, "The database isn't set up yet.");

    const change = readChange(await request.json().catch(() => null));
    if (!change) return fail(400, "Something went wrong. Please try again.");

    const { id } = await params;
    const result = await changeBooking(id, change, {
      origin: siteOrigin(request),
      owner: me.role === "owner",
    });
    if (!result.ok) return fail(result.status, result.error);
    return json(result);
  } catch (error) {
    console.error("[admin change booking]", error);
    return fail(
      503,
      "That change couldn't be saved right now. Please try again.",
    );
  }
}

/** Moves a booking to Bookings > Deleted, where it can be restored for
 *  30 days (lib/deletedBookings.ts). Its time opens up on the website and
 *  its open payment links stop working. With ?forever=1, a booking that's
 *  already in Deleted is removed for good. Nobody is emailed and nothing
 *  is refunded: money already paid stays in Square. */
export async function DELETE(request: Request, { params }: Ctx) {
  try {
    await connection();
    if (!sameOrigin(request)) return fail(403, "That request was refused.");
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
    const { id } = await params;
    const forever = new URL(request.url).searchParams.get("forever") === "1";
    if (forever) {
      const done = await deleteForever(id);
      if (!done.ok) return fail(done.status, done.error);
      return json({ ok: true });
    }
    const done = await softDelete(id);
    if (!done.ok) return fail(done.status, done.error);
    const row = await db.booking.findUniqueOrThrow({ where: { id } });
    return json({ ok: true, booking: await adminView(row) });
  } catch (error) {
    console.error("[admin delete booking]", error);
    return fail(
      503,
      "The booking couldn't be deleted right now. Please try again.",
    );
  }
}
