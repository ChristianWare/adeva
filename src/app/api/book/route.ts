import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { bookAndPay, readRequest } from "@/lib/bookings";
import { dbConfigured } from "@/lib/db";
import { signedFrom } from "@/lib/intake";

/** The booking page's "Pay and book": holds the time, charges the card
 *  through the connected Square account, saves the booking and sends the
 *  emails. The price is worked out here, never taken from the browser. */
export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  if (!dbConfigured()) {
    return fail(503, "Online booking isn't set up yet. Please text Dionna to book.");
  }

  const body = readRequest(await request.json().catch(() => null));
  if (!body) return fail(400, "Something went wrong. Please try again.");

  try {
    const result = await bookAndPay(
      body,
      siteOrigin(request),
      signedFrom(request),
    );
    if (!result.ok) {
      return json({ error: result.error, taken: result.taken ?? false }, result.status);
    }
    return json(result);
  } catch (error) {
    console.error("[book]", error);
    return fail(
      500,
      "Something went wrong on our side, and your card wasn't charged. Please try again, or text Dionna.",
    );
  }
}
