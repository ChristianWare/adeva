import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { db, dbConfigured } from "@/lib/db";
import { checkEvent } from "@/lib/eventInput";
import { EVENTS_TAG, inputToRow } from "@/lib/eventsData";
import { toAdminEvent } from "@/lib/adminEvents";
import { soldByEvent } from "@/lib/ticketOrders";

/** Change, publish, unpublish or delete one event added in the admin. */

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
    const sold = (await soldByEvent()).get(id);
    return json({ event: toAdminEvent(row, sold) });
  } catch (error) {
    console.error("[admin events change]", error);
    return fail(503, DB_DOWN);
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  await connection();
  try {
    const refused = await allowed(request);
    if (refused) return refused;
    const { id } = await params;
    const orders = await db.ticketOrder.count({ where: { eventId: id } });
    if (orders > 0) {
      return fail(
        409,
        "People have tickets for this event, so it can't be deleted. Take it off the site instead.",
      );
    }
    await db.event.delete({ where: { id } }).catch(() => null);
    revalidateTag(EVENTS_TAG, { expire: 0 });
    return json({ ok: true });
  } catch (error) {
    console.error("[admin events delete]", error);
    return fail(503, DB_DOWN);
  }
}
