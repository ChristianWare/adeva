import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { uploadTicket } from "@/lib/cloudinary";

/** A signed permission to upload one photo to Cloudinary, for admins
 *  only. The photo itself goes straight from the browser to Cloudinary. */
export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    const ticket = uploadTicket();
    if (!ticket) {
      return fail(
        503,
        "Photo uploads aren't set up yet (the Cloudinary settings are missing).",
      );
    }
    return json(ticket);
  } catch (error) {
    console.error("[uploads]", error);
    return fail(503, "Couldn't start the upload. Try again.");
  }
}
