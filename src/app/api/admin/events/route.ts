import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { db, dbConfigured } from "@/lib/db";
import { checkEvent } from "@/lib/eventInput";
import { EVENTS_TAG, inputToRow, newEventId } from "@/lib/eventsData";
import { toAdminEvent } from "@/lib/adminEvents";
import { soldByEvent } from "@/lib/ticketOrders";
import { record } from "@/lib/history";

/** Events added in the admin: list them, or add one. Publishing one puts
 *  it on the home page and the Events page straight away. */

const DB_DOWN = "The admin can't reach its database right now.";

export async function GET() {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return json({ events: [] });
    const [rows, sold] = await Promise.all([
      db.event.findMany({ orderBy: { start: "asc" } }),
      soldByEvent(),
    ]);
    return json({ events: rows.map((r) => toAdminEvent(r, sold.get(r.id))) });
  } catch (error) {
    console.error("[admin events]", error);
    return fail(503, DB_DOWN);
  }
}

export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return fail(503, DB_DOWN);

    const checked = checkEvent(await request.json().catch(() => null));
    if (!checked.ok) return fail(400, checked.error);

    const id = await newEventId(checked.event.title, checked.event.day);
    const row = await db.event.create({
      data: { id, ...inputToRow(checked.event) },
    });
    revalidateTag(EVENTS_TAG, { expire: 0 });
    await record(me, {
      area: "event",
      targetId: row.id,
      label: row.title,
      action: row.published
        ? "Added the event and published it"
        : "Added the event as a draft",
    });
    return json({ event: toAdminEvent(row) }, 201);
  } catch (error) {
    console.error("[admin events add]", error);
    return fail(503, DB_DOWN);
  }
}
