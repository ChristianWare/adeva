import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { addAttendee, attendees, readNewAttendee } from "@/lib/ticketOrders";

/** Who has tickets for an event, and adding someone to it (POST). */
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

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
    const input = readNewAttendee(await request.json().catch(() => null));
    if (!input) return fail(400, "Something went wrong. Please try again.");
    const result = await addAttendee(
      (await params).id,
      input,
      siteOrigin(request),
    );
    if (!result.ok) return fail(result.status, result.error);
    return json({ ok: true, emailed: result.emailed });
  } catch (error) {
    console.error("[admin add attendee]", error);
    return fail(503, "They couldn't be added right now. Please try again.");
  }
}
