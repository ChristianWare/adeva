import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import {
  addTimeOff,
  readTimeOff,
  readTimeOffInput,
  removeTimeOff,
} from "@/lib/timeOff";
import { daysText, record } from "@/lib/history";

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

/** Written in the change history, under Hours. */
async function note(action: string) {
  const me = await currentAdmin();
  if (me) {
    await record(me, {
      area: "settings",
      targetId: "hours",
      label: "Time off",
      action,
    });
  }
}

export async function POST(request: Request) {
  const refused = await check(request);
  if (refused) return refused;
  const read = readTimeOffInput(await request.json().catch(() => null));
  if (!read.ok) return fail(400, read.error);
  try {
    const timeOff = await addTimeOff(read.t);
    await note(`Added time off: ${daysText(read.t.from, read.t.to)}`);
    return json({ timeOff });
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
    const gone = (await readTimeOff()).find((t) => t.id === id);
    const timeOff = await removeTimeOff(id);
    if (gone) await note(`Removed time off: ${daysText(gone.from, gone.to)}`);
    return json({ timeOff });
  } catch (error) {
    console.error("[time off]", error);
    return fail(503, DB_DOWN);
  }
}
