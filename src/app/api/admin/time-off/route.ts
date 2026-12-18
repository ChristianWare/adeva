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
import { spanText } from "@/lib/admin/data";
import type { TimeOff } from "@/lib/hours";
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

/** "Wed, Feb 10 – Fri, Feb 12", or "Thu, Jan 7, 1:00–2:00 pm (Meeting)". */
const offText = (t: Omit<TimeOff, "id">) =>
  t.start !== undefined && t.end !== undefined
    ? `${daysText(t.from, t.to)}, ${spanText(t.start, t.end)} (${t.label})`
    : daysText(t.from, t.to);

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
    await note(`Added time off: ${offText(read.t)}`);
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
    if (gone) await note(`Removed time off: ${offText(gone)}`);
    return json({ timeOff });
  } catch (error) {
    console.error("[time off]", error);
    return fail(503, DB_DOWN);
  }
}
