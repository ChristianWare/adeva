import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { readVenue, savedVenue, saveVenue, zoomLinkOk } from "@/lib/venue";
import { record } from "@/lib/history";

/** The studio address and Zoom details clients get in their emails
 *  (Settings > Studio & Zoom). Anyone signed in can see them; only the
 *  owner can change them. */

const DB_DOWN = "The admin can't reach its database right now.";

export async function GET() {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  try {
    return json({
      venue: await savedVenue(),
      // What's set on Vercel, shown as the fallback for a blank box.
      fallback: {
        address: Boolean(process.env.STUDIO_ADDRESS?.trim()),
        zoomLink: Boolean(process.env.ZOOM_LINK?.trim()),
      },
    });
  } catch (error) {
    console.error("[venue]", error);
    return fail(503, DB_DOWN);
  }
}

export async function PUT(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can change this.");
  if (!dbConfigured()) return fail(503, DB_DOWN);
  const venue = readVenue(await request.json().catch(() => null));
  if (!venue) return fail(400, "Something went wrong. Please try again.");
  if (!zoomLinkOk(venue.zoomLink)) {
    return fail(
      400,
      "The Zoom link should start with https:// (copy it from Zoom).",
    );
  }
  try {
    const saved = await saveVenue(venue);
    await record(me, {
      area: "settings",
      targetId: "settings",
      label: "Studio & Zoom",
      action: "Changed the studio address or Zoom details",
    });
    return json({ venue: saved });
  } catch (error) {
    console.error("[venue]", error);
    return fail(503, DB_DOWN);
  }
}
