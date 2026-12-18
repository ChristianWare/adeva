import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { db, dbConfigured } from "@/lib/db";
import { checkEvent } from "@/lib/eventInput";
import { EVENTS_TAG, inputToRow } from "@/lib/eventsData";
import { toAdminEvent } from "@/lib/adminEvents";
import { soldByEvent } from "@/lib/ticketOrders";
import { record } from "@/lib/history";

/** Change, publish or unpublish one event added in the admin. Deleting
 *  goes through Trash (api/admin/trash). */

type Ctx = { params: Promise<{ id: string }> };

const DB_DOWN = "The admin can't reach its database right now.";

async function allowed(request: Request) {
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (!dbConfigured()) return fail(503, DB_DOWN);
  return null;
}

/** The whole form, or just { published } to publish or unpublish. */
export async function PATCH(request: Request, { params }: Ctx) {
  await connection();
  try {
    const refused = await allowed(request);
    if (refused) return refused;
    const { id } = await params;
    const existing = await db.event.findUnique({ where: { id } });
    if (!existing) return fail(404, "That event is gone.");
    if (existing.deletedAt) {
      return fail(409, "This event is in Trash. Restore it first.");
    }

    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;

    let data;
    if (body && Object.keys(body).length === 1 && "published" in body) {
      const published = body.published === true;
      if (published && !existing.summary) {
        return fail(400, "Add a short description before publishing.");
      }
      data = { published };
    } else {
      const checked = checkEvent(body);
      if (!checked.ok) return fail(400, checked.error);
      data = inputToRow(checked.event);
    }

    const row = await db.event.update({ where: { id }, data });
    revalidateTag(EVENTS_TAG, { expire: 0 });
    const me = await currentAdmin();
    if (me) {
      const onlyPublish = Object.keys(data).length === 1;
      const turned =
        row.published === existing.published
          ? ""
          : row.published
            ? "published it"
            : "took it off the site";
      await record(me, {
        area: "event",
        targetId: id,
        label: row.title,
        action: onlyPublish
          ? turned
            ? turned[0].toUpperCase() + turned.slice(1)
            : "Saved it"
          : turned
            ? `Changed the event and ${turned}`
            : "Changed the event",
      });
    }
    const sold = (await soldByEvent()).get(id);
    return json({ event: toAdminEvent(row, sold) });
  } catch (error) {
    console.error("[admin events change]", error);
    return fail(503, DB_DOWN);
  }
}
