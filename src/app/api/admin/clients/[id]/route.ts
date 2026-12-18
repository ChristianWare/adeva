import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { saveClientNotes } from "@/lib/clientImport";
import { dbConfigured } from "@/lib/db";
import { clientLabel, record } from "@/lib/history";

/** Dionna's notes about a client. Only the owner's login sees them. */

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can change this.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  try {
    const { id } = await params;
    const result = await saveClientNotes(
      id,
      await request.json().catch(() => null),
    );
    if (!result.ok) return fail(result.status, result.error);
    await record(me, {
      area: "client",
      targetId: id,
      label: await clientLabel(id),
      action: "Changed the notes",
    });
    return json({ notes: result.notes });
  } catch (error) {
    console.error("[admin client notes]", error);
    return fail(
      503,
      "The notes couldn't be saved right now. Please try again.",
    );
  }
}
