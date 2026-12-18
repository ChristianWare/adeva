import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { markPaper, sendFormLink } from "@/lib/forms";

/** A client's intake form, from the admin: email them the link to fill
 *  it in ("send"), or mark it signed on paper ("paper"). */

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
      return json({ ok: true });
    }
    if (body?.action === "send") {
      const result = await sendFormLink({
        clientId: id,
        bookingId: typeof body.bookingId === "string" ? body.bookingId : null,
        origin: siteOrigin(request),
        message:
          typeof body.message === "string" ? body.message.slice(0, 1000) : "",
      });
      if (!result.ok) return fail(result.status, result.error);
      return json({ ok: true, emailed: true });
    }
    return fail(400, "Something went wrong. Please try again.");
  } catch (error) {
    console.error("[admin form]", error);
    return fail(503, "That didn't work just now. Please try again.");
  }
}
