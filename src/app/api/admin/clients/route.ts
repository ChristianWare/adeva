import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { addAdminClient } from "@/lib/bookings";
import { dbConfigured } from "@/lib/db";
import { record } from "@/lib/history";

/** A client added by hand (Clients > Add client), before any booking. */
export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  try {
    const result = await addAdminClient(
      await request.json().catch(() => null),
      me.role === "owner",
    );
    if (!result.ok) return fail(400, result.error);
    await record(me, {
      area: "client",
      targetId: result.client.id,
      label: result.client.name,
      action: "Added the client",
    });
    return json({ client: result.client });
  } catch (error) {
    console.error("[admin add client]", error);
    return fail(
      503,
      "The client couldn't be saved right now. Please try again.",
    );
  }
}
