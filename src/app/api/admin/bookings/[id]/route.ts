import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { changeBooking, readChange } from "@/lib/bookingChanges";
import { dbConfigured } from "@/lib/db";
import { bookingChangeText, bookingLabel, record } from "@/lib/history";

/** One change to a saved booking: cancel, restore, done, no-show,
 *  reschedule, balance paid, health flags reviewed or a private note.
 *  The client can be emailed about the ones that affect them. Deleting
 *  goes through Trash (api/admin/trash). */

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
    await record(me, {
      area: "booking",
      targetId: id,
      label: await bookingLabel(id),
      action: bookingChangeText(change, result),
    });
    return json(result);
  } catch (error) {
    console.error("[admin change booking]", error);
    return fail(
      503,
      "That change couldn't be saved right now. Please try again.",
    );
  }
}
