import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { squareSetup } from "@/lib/square/config";
import { checkConnection } from "@/lib/square/connection";

/** "Check connection": asks Square a harmless question with the saved
 *  access, and refreshes the list of locations. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");

    const setup = squareSetup();
    if (!setup.ready) return fail(503, "Square isn't set up on this site.");

    const result = await checkConnection(setup);
    if (result.ok) return json({ connection: result.connection });
    if (result.reason === "none") return fail(404, "Square isn't connected.");
    if (result.reason === "revoked") {
      return fail(
        409,
        "Square says this site no longer has access. Connect again to turn payments back on.",
      );
    }
    return fail(502, "Square couldn't be reached. Try again in a minute.");
  } catch (error) {
    console.error("[square check]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
