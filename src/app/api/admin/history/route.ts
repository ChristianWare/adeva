import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { readHistory } from "@/lib/history";

/** Change history (lib/history.ts), for the owner's login. Narrow it with
 *  ?area=&id= (one booking, client or event), ?who= (a login's id) and
 *  ?before= (the last time shown, for the next page). */
export async function GET(request: Request) {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can see this.");
  if (!dbConfigured()) return json({ entries: [], people: [], more: false });
  try {
    const q = new URL(request.url).searchParams;
    return json(
      await readHistory({
        area: q.get("area"),
        targetId: q.get("id"),
        adminId: q.get("who"),
        before: q.get("before"),
        limit: Number(q.get("limit")) || undefined,
      }),
    );
  } catch (error) {
    console.error("[admin history]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
