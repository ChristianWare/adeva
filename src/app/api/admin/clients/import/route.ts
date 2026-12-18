import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { importClients } from "@/lib/clientImport";
import { dbConfigured } from "@/lib/db";
import { record } from "@/lib/history";

/** Clients from Square's customer export (Clients > Import from Square).
 *  Without `save` it only says what would happen, for the preview. */
export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  try {
    const result = await importClients(await request.json().catch(() => null), {
      canSeeHealth: me.role === "owner",
    });
    if (!result.ok) return fail(400, result.error);
    if (result.clients) {
      const { added, updated } = result.plan;
      await record(me, {
        area: "client",
        label: "Clients",
        action: `Imported from Square: ${added.length} new, ${updated.length} updated`,
      });
    }
    return json(result);
  } catch (error) {
    console.error("[admin import clients]", error);
    return fail(
      503,
      "The clients couldn't be imported right now. Nothing was saved. Please try again.",
    );
  }
}
