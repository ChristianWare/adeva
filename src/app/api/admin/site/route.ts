import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import {
  freshSite,
  readSiteEdit,
  saveSite,
  SITE_TAG,
} from "@/lib/siteSettings";

/** Dionna's business details and booking policy wording (Settings).
 *  Saving updates the whole site at once: pages, emails and receipts.
 *  Anyone signed in can see them; only the owner can change them. */

const DB_DOWN = "The admin can't reach its database right now.";

export async function GET() {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  return json({ site: await freshSite() });
}

export async function PUT(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can change this.");
  if (!dbConfigured()) return fail(503, DB_DOWN);
  const read = readSiteEdit(await request.json().catch(() => null));
  if (!read.ok) return fail(400, read.error);
  try {
    const site = await saveSite(read.edit);
    // Every page showing them is rebuilt on its next visit.
    revalidateTag(SITE_TAG, { expire: 0 });
    return json({ site });
  } catch (error) {
    console.error("[site settings]", error);
    return fail(503, DB_DOWN);
  }
}
