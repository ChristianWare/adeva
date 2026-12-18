import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { db, dbConfigured } from "@/lib/db";
import {
  codeTaken,
  listCodes,
  readCodeInput,
  ruleOf,
  toAdminDiscount,
} from "@/lib/discountCodes";
import { ruleLabel } from "@/lib/discounts";
import { record } from "@/lib/history";

/** Discount codes (the owner's login): list them, or add one. */

async function owner(request?: Request) {
  if (request && !sameOrigin(request)) {
    return fail(403, "That request was refused.");
  }
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can do that.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  return null;
}

export async function GET() {
  await connection();
  const refused = await owner();
  if (refused) return refused;
  try {
    return json({ codes: await listCodes() });
  } catch (error) {
    console.error("[admin discounts]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}

export async function POST(request: Request) {
  await connection();
  const refused = await owner(request);
  if (refused) return refused;
  try {
    const input = readCodeInput(await request.json().catch(() => null));
    if (!input.ok) return fail(400, input.error);
    if (await codeTaken(input.data.code)) {
      return fail(409, "There's already a code with that name.");
    }
    const row = await db.discountCode.create({ data: input.data });
    const me = await currentAdmin();
    if (me) {
      const event = row.eventId
        ? await db.event.findUnique({
            where: { id: row.eventId },
            select: { title: true },
          })
        : null;
      await record(me, {
        area: "discount",
        targetId: row.id,
        label: row.code,
        action: `Added the code: ${ruleLabel(ruleOf(row))}${event ? ` on ${event.title} tickets` : ""}`,
      });
    }
    return json({ code: toAdminDiscount(row) }, 201);
  } catch (error) {
    console.error("[admin discount add]", error);
    return fail(503, "The code couldn't be saved right now. Please try again.");
  }
}
