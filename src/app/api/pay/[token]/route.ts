import { connection } from "next/server";
import { fail, json, siteOrigin } from "@/lib/admin/http";
import { db, dbConfigured } from "@/lib/db";
import { chargeBooking, type PayKind } from "@/lib/payments";

/** A client paying a link Dionna sent: charges their card for the amount
 *  fixed on the link, and records it on the booking. */

type Ctx = { params: Promise<{ token: string }> };

export async function POST(request: Request, { params }: Ctx) {
  await connection();
  try {
    if (!dbConfigured()) return fail(503, "Payments aren't set up yet.");
    const { token } = await params;
    const link = await db.paymentLink.findUnique({ where: { token } });
    if (!link || link.status === "void") {
      return fail(404, "This link isn't active any more. Please text Dionna.");
    }
    if (link.status === "paid") {
      return fail(409, "This has already been paid. Thank you!");
    }
    const body = (await request.json().catch(() => null)) as {
      token?: unknown;
    } | null;
    const card = typeof body?.token === "string" ? body.token : "";
    if (!card) return fail(400, "Please enter your card details.");

    const result = await chargeBooking({
      bookingId: link.bookingId,
      kind: link.kind as PayKind,
      token: card,
      origin: siteOrigin(request),
      linkId: link.id,
      notify: true,
    });
    if (!result.ok) return fail(result.status, result.error);
    return json({
      ok: true,
      amount: result.amount,
      receiptUrl: result.receiptUrl,
      emailed: result.emailed,
    });
  } catch (error) {
    console.error("[pay link]", error);
    return fail(
      503,
      "Something went wrong and your card wasn't charged. Please try again in a minute.",
    );
  }
}
