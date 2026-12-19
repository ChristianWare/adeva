import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { saveClientDetails, saveClientNotes } from "@/lib/clientImport";
import { dbConfigured } from "@/lib/db";
import { clientLabel, detailChangeText, record } from "@/lib/history";

/** One client, from the owner's login: their details ({ details: { name,
 *  phone, email, priorFirstSession } }) or Dionna's notes ({ notes }). */

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Ctx) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can change this.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;

  if (body && "details" in body) {
    try {
      const result = await saveClientDetails(id, body.details, true);
      if (!result.ok) return fail(result.status, result.error);
      await record(
        me,
        result.changes.map((c) => ({
          area: "client" as const,
          targetId: id,
          label: result.client.name,
          action: detailChangeText(c),
        })),
      );
      return json({ client: result.client, changed: result.changes.length });
    } catch (error) {
      console.error("[admin client details]", error);
      return fail(
        503,
        "The changes couldn't be saved right now. Please try again.",
      );
    }
  }

  try {
    const result = await saveClientNotes(id, body);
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
