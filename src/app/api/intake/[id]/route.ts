import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { dbConfigured } from "@/lib/db";
import { signFromLink } from "@/lib/forms";
import { formKeyOk, signedFrom } from "@/lib/intake";

/** A client signing their intake form from the link in their email. The
 *  link's key is checked, so only someone sent the link can sign. */

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Ctx) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    if (!dbConfigured()) return fail(503, "Forms aren't set up yet.");
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    if (!formKeyOk(id, body?.k)) {
      return fail(404, "This link isn't working. Please text Dionna.");
    }
    const result = await signFromLink({
      clientId: id,
      bookingId: typeof body?.b === "string" ? body.b : null,
      form: body?.form,
      origin: siteOrigin(request),
      from: signedFrom(request),
    });
    if (!result.ok) return fail(result.status, result.error);
    return json({ ok: true });
  } catch (error) {
    console.error("[intake]", error);
    return fail(
      500,
      "Your form couldn't be saved just now. Please try again in a minute.",
    );
  }
}
