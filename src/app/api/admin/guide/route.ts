import { connection } from "next/server";
import { db } from "@/lib/db";
import { SETUP_IDS } from "@/lib/admin/guide";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";

/** The admin's help, per login: whether the welcome tour has been seen,
 *  and which setup steps were ticked off by hand. */

const DB_DOWN = "The admin can't reach its database right now.";

export async function GET() {
  // Wait for a real request. Without this, the build tries to run the
  // handler ahead of time, where there are no cookies to read.
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    const row = await db.adminUser.findUnique({
      where: { id: me.id },
      select: { tourSeenAt: true, setupDone: true },
    });
    return json({
      tourSeen: Boolean(row?.tourSeenAt),
      setupDone: row?.setupDone ?? [],
    });
  } catch (error) {
    console.error("[admin guide]", error);
    return fail(503, DB_DOWN);
  }
}

/** { tourSeen: true | false } and/or { step: id, done: true | false }. */
export async function PATCH(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "Not allowed.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");

    const body = (await request.json().catch(() => null)) as {
      tourSeen?: unknown;
      step?: unknown;
      done?: unknown;
    } | null;
    if (!body) return fail(400, "Nothing to save.");

    const row = await db.adminUser.findUnique({
      where: { id: me.id },
      select: { setupDone: true },
    });
    if (!row) return fail(401, "Not signed in.");

    const data: { tourSeenAt?: Date | null; setupDone?: string[] } = {};
    if (typeof body.tourSeen === "boolean") {
      data.tourSeenAt = body.tourSeen ? new Date() : null;
    }
    if (typeof body.step === "string" && SETUP_IDS.includes(body.step)) {
      const rest = row.setupDone.filter((s) => s !== body.step);
      data.setupDone = body.done === false ? rest : [...rest, body.step];
    }
    if (Object.keys(data).length === 0) return fail(400, "Nothing to save.");

    const saved = await db.adminUser.update({
      where: { id: me.id },
      data,
      select: { tourSeenAt: true, setupDone: true },
    });
    return json({
      tourSeen: Boolean(saved.tourSeenAt),
      setupDone: saved.setupDone,
    });
  } catch (error) {
    console.error("[admin guide]", error);
    return fail(503, DB_DOWN);
  }
}
