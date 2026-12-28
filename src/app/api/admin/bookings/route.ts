import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import {
  addAdminBooking,
  adminBookings,
  readAdminBooking,
} from "@/lib/bookings";
import type { AdminBooking } from "@/lib/admin/data";
import { sessionById } from "@/lib/bookingConfig";
import { dbConfigured } from "@/lib/db";
import { bookingLabel, record } from "@/lib/history";

/** For the history, when a booking was added at a price of Dionna's own
 *  (not the usual one, a code's, or No charge). */
function ownPriceNote(b: AdminBooking) {
  const usual = sessionById(b.sessionId)?.price;
  return b.price !== undefined &&
    b.price > 0 &&
    !b.discount &&
    usual !== undefined &&
    b.price !== usual
    ? ` at $${b.price} (usually $${usual})`
    : "";
}

/** The bookings made on the website, for every admin page. Health
 *  details only go to the owner. */
export async function GET() {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return json({ bookings: [], clients: [] });
    return json(await adminBookings(me.role === "owner"));
  } catch (error) {
    console.error("[admin bookings]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}

/** A booking added by hand (text, phone or in person). Saved like an
 *  online one, so the website won't offer that time, and the client can
 *  be emailed their confirmation. */
export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return fail(503, "The database isn't set up yet.");

    const input = readAdminBooking(await request.json().catch(() => null));
    if (!input) return fail(400, "Something went wrong. Please try again.");

    const result = await addAdminBooking(input, siteOrigin(request));
    if (!result.ok) return fail(result.status, result.error);
    await record(me, {
      area: "booking",
      targetId: result.booking.id,
      label: await bookingLabel(result.booking.id),
      action:
        "Added the booking" +
        ownPriceNote(result.booking) +
        (result.emailed ? " · emailed the client" : ""),
    });
    return json(result);
  } catch (error) {
    console.error("[admin add booking]", error);
    return fail(
      503,
      "The booking couldn't be saved right now. Please try again.",
    );
  }
}
