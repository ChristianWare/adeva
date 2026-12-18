import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { db, dbConfigured } from "@/lib/db";
import {
  codeTaken,
  deleteCode,
  listCodes,
  readCodeInput,
} from "@/lib/discountCodes";
import { record } from "@/lib/history";

/** One discount code: change it (or just turn it on or off), or delete a
 *  code that's never been used. */

type Ctx = { params: Promise<{ id: string }> };

async function owner(request: Request) {
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (me.role !== "owner") return fail(403, "Only the owner can do that.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  return null;
}

export async function PATCH(request: Request, { params }: Ctx) {
  await connection();
  const refused = await owner(request);
  if (refused) return refused;
  try {
    const { id } = await params;
    const existing = await db.discountCode.findUnique({ where: { id } });
    if (!existing) return fail(404, "That code is gone.");
    const body = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    let action = "Changed the code";
    if (body && Object.keys(body).length === 1 && "active" in body) {
      await db.discountCode.update({
        where: { id },
        data: { active: body.active === true },
      });
      action = body.active === true ? "Turned it on" : "Turned it off";
    } else {
      const input = readCodeInput(body);
      if (!input.ok) return fail(400, input.error);
      if (await codeTaken(input.data.code, id)) {
        return fail(409, "There's already a code with that name.");
      }
      await db.discountCode.update({ where: { id }, data: input.data });
    }
    const code = (await listCodes()).find((c) => c.id === id);
    const me = await currentAdmin();
    if (me) {
      await record(me, {
        area: "discount",
        targetId: id,
        label: code?.code ?? existing.code,
        action,
      });
    }
    return json({ code });
  } catch (error) {
    console.error("[admin discount change]", error);
    return fail(503, "The code couldn't be saved right now. Please try again.");
  }
}

export async function DELETE(request: Request, { params }: Ctx) {
  await connection();
  const refused = await owner(request);
  if (refused) return refused;
  try {
    const id = (await params).id;
    const before = await db.discountCode.findUnique({
      where: { id },
      select: { code: true },
    });
    const done = await deleteCode(id);
    if (!done.ok) return fail(409, done.error);
    const me = await currentAdmin();
    if (me && before) {
      await record(me, {
        area: "discount",
        targetId: id,
        label: before.code,
        action: "Deleted the code",
      });
    }
    return json({ ok: true });
  } catch (error) {
    console.error("[admin discount delete]", error);
    return fail(503, "That didn't work just now. Please try again.");
  }
}
