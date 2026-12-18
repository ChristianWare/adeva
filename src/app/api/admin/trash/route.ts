import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { recordTrash, trashLabels } from "@/lib/history";
import {
  deleteForGood,
  emptyTrash,
  inTrash,
  moveToTrash,
  readIds,
  restoreFromTrash,
} from "@/lib/trash";

/** Trash (lib/trash.ts), for the owner's login only. `action` is "trash"
 *  (move bookings, clients or events there), "restore", "forever" (delete
 *  for good) or "empty". The ids come as { bookings, clients, events }. */
export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can do that.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  try {
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    const action = body?.action;
    if (action === "empty") {
      const ids = await inTrash({ deletedAt: { not: null } });
      const labels = await trashLabels(ids);
      const count = await emptyTrash();
      await recordTrash(me, "empty", ids, labels);
      return json({ count });
    }
    const ids = readIds(body);
    if (!ids) return fail(400, "Nothing was chosen.");
    if (action !== "trash" && action !== "restore" && action !== "forever") {
      return fail(400, "Something went wrong. Please try again.");
    }
    const labels = await trashLabels(ids);
    const result =
      action === "trash"
        ? { count: await moveToTrash(ids) }
        : action === "restore"
          ? await restoreFromTrash(ids)
          : { count: await deleteForGood(ids) };
    await recordTrash(me, action, ids, labels);
    return json(result);
  } catch (error) {
    console.error("[admin trash]", error);
    return fail(503, "That didn't work just now. Nothing was changed.");
  }
}
