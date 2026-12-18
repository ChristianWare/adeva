import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { createPayLink, type PayKind } from "@/lib/payments";
import { bookingLabel, payKindText, record } from "@/lib/history";

/** Makes a payment link for a saved booking (the deposit, the full price
 *  or the balance), and emails it to the client when asked. */

type Ctx = { params: Promise<{ id: string }> };

const KINDS: PayKind[] = ["deposit", "full", "balance"];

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
    const kind = KINDS.find((k) => k === body?.kind);
    if (!kind) return fail(400, "Choose what the link is for.");
    const { id } = await params;
    const result = await createPayLink(id, kind, {
      email: body?.email === true,
      origin: siteOrigin(request),
      message:
        typeof body?.message === "string" ? body.message.slice(0, 1000) : "",
    });
    if (!result.ok) return fail(result.status, result.error);
    await record(me, {
      area: "booking",
      targetId: id,
      label: await bookingLabel(id),
      action: `Made a $${result.amount} payment link for the ${payKindText(kind)}${result.emailed ? " and emailed it" : ""}`,
    });
    return json(result);
  } catch (error) {
    console.error("[admin pay link]", error);
    return fail(503, "The link couldn't be made right now. Please try again.");
  }
}
