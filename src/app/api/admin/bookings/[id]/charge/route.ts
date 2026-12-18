import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { chargeBooking, type PayKind } from "@/lib/payments";
import { bookingLabel, payKindText, record } from "@/lib/history";

/** Charges a card Dionna types in (a client paying over the phone) for a
 *  saved booking, and records it. */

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
    const token = typeof body?.token === "string" ? body.token : "";
    if (!kind || !token) return fail(400, "Please enter the card details.");
    const { id } = await params;
    const result = await chargeBooking({
      bookingId: id,
      kind,
      token,
      origin: siteOrigin(request),
      // The receipt always goes to the client.
      notify: true,
    });
    if (!result.ok) return fail(result.status, result.error);
    await record(me, {
      area: "booking",
      targetId: id,
      label: await bookingLabel(id),
      action: `Charged a card $${result.amount} for the ${payKindText(kind)}`,
    });
    return json(result);
  } catch (error) {
    console.error("[admin charge]", error);
    return fail(
      503,
      "The card couldn't be charged right now. Please try again.",
    );
  }
}
