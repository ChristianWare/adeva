import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { markPaper } from "@/lib/forms";
import { clientLabel, record } from "@/lib/history";

/** A client's intake form, from the admin: mark it signed on paper
 *  ("paper"). (Clients get the form while booking, or from the button in
 *  their confirmation and reminder emails.) */

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Ctx) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    const { id } = await params;
    if (body?.action === "paper") {
      const result = await markPaper(id);
      if (!result.ok) return fail(result.status, result.error);
      await record(me, {
        area: "client",
        targetId: id,
        label: await clientLabel(id),
        action: "Marked the intake form signed on paper",
      });
      return json({ ok: true });
    }
    return fail(400, "Something went wrong. Please try again.");
  } catch (error) {
    console.error("[admin form]", error);
    return fail(503, "That didn't work just now. Please try again.");
  }
}
