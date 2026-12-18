import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { addTimeOff, readTimeOffInput, removeTimeOff } from "@/lib/timeOff";

/** Adding and removing Dionna's time off. Online booking offers no times
 *  on those days. Owner only. */

const DB_DOWN = "The admin can't reach its database right now.";

async function check(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can change this.");
  if (!dbConfigured()) return fail(503, DB_DOWN);
  return null;
}

export async function POST(request: Request) {
  const refused = await check(request);
  if (refused) return refused;
  const read = readTimeOffInput(await request.json().catch(() => null));
  if (!read.ok) return fail(400, read.error);
  try {
    return json({ timeOff: await addTimeOff(read.t) });
  } catch (error) {
    console.error("[time off]", error);
    return fail(503, DB_DOWN);
  }
}

export async function DELETE(request: Request) {
  const refused = await check(request);
  if (refused) return refused;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!id) return fail(400, "Something went wrong. Please try again.");
  try {
    return json({ timeOff: await removeTimeOff(id) });
  } catch (error) {
    console.error("[time off]", error);
    return fail(503, DB_DOWN);
  }
}
