import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { attendees } from "@/lib/ticketOrders";

/** Who has tickets for an event. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return json({ attendees: [] });
    return json({ attendees: await attendees((await params).id) });
  } catch (error) {
    console.error("[admin attendees]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
