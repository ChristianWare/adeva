import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { SQUARE_CALLBACK_PATH, squareSetup } from "@/lib/square/config";
import {
  chooseLocation,
  disconnect,
  getConnection,
  toPublic,
} from "@/lib/square/connection";
import { record } from "@/lib/history";

/** The Square card in Settings: read the connection, pick the location,
 *  or disconnect. Tokens are never part of any reply. */

const DB_DOWN = "The admin can't reach its database right now.";

/** Where things stand. Any signed-in admin can read it. */
export async function GET(request: Request) {
  // Wait for a real request. Without this, the build tries to run the
  // handler ahead of time, where there are no cookies to read.
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");

    const setup = squareSetup();
    const row = dbConfigured() ? await getConnection(setup.env) : null;
    return json({
      environment: setup.env,
      ready: setup.ready,
      problems: setup.problems,
      redirectUrl: `${siteOrigin(request)}${SQUARE_CALLBACK_PATH}`,
      canManage: me.role === "owner",
      connection: row ? toPublic(row) : null,
    });
  } catch (error) {
    console.error("[square status]", error);
    return fail(503, DB_DOWN);
  }
}

/** Choose the location payments are taken under. Owner only. */
export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (me.role !== "owner") {
      return fail(403, "Only the owner can change the Square connection.");
    }

    const body = (await request.json().catch(() => null)) as {
      locationId?: unknown;
    } | null;
    if (typeof body?.locationId !== "string") {
      return fail(400, "Choose a location.");
    }

    const row = await chooseLocation(squareSetup().env, body.locationId);
    if (!row) return fail(400, "That location can't take card payments.");
    await record(me, {
      area: "settings",
      targetId: "settings",
      label: "Square",
      action: "Chose the location payments go to",
    });
    return json({ connection: toPublic(row) });
  } catch (error) {
    console.error("[square location]", error);
    return fail(503, DB_DOWN);
  }
}

/** Disconnect: ends this site's access at Square. Owner only. */
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (me.role !== "owner") {
      return fail(403, "Only the owner can change the Square connection.");
    }

    const setup = squareSetup();
    if (!setup.ready) return fail(503, "Square isn't set up on this site.");
    await disconnect(setup);
    await record(me, {
      area: "settings",
      targetId: "settings",
      label: "Square",
      action: "Disconnected Square",
    });
    console.info(`[square] disconnected (${setup.env}) by ${me.username}`);
    return json({ ok: true });
  } catch (error) {
    console.error("[square disconnect]", error);
    return fail(
      502,
      "Square couldn't be reached, so nothing was disconnected. Try again in a minute.",
    );
  }
}
