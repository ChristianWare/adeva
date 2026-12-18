import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { db, dbConfigured } from "@/lib/db";
import { findUsable, ruleOf, type CodeUse } from "@/lib/discountCodes";
import { ruleLabel } from "@/lib/discounts";

/** "Have a discount code?" on the booking page and at ticket checkout:
 *  whether the code works here, and what it takes off. Paying checks it
 *  again. Each network address can try 30 codes an hour. */

const PER_HOUR = 30;

export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  if (!dbConfigured()) return fail(503, "Codes can't be checked right now.");
  const b = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const str = (v: unknown, max: number) =>
    typeof v === "string" ? v.trim().slice(0, max) : "";
  const day = str(b?.day, 10);
  const use: CodeUse | null =
    b?.kind === "session"
      ? { kind: "session", sessionId: str(b.sessionId, 40), day }
      : b?.kind === "tickets"
        ? { kind: "tickets", eventId: str(b.eventId, 120), day }
        : null;
  if (!use) return fail(400, "Something went wrong. Please try again.");
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const key = `code:${ip}`;
    const hourAgo = new Date(Date.now() - 3_600_000);
    const row = await db.loginThrottle.findUnique({ where: { key } });
    const count = row && row.updatedAt > hourAgo ? row.fails : 0;
    if (count >= PER_HOUR) {
      return fail(429, "Too many tries. Please try again later.");
    }
    await db.loginThrottle.upsert({
      where: { key },
      create: { key, fails: 1 },
      update: { fails: count + 1 },
    });
    // Admin-only codes work for the signed-in owner (Add booking).
    const admin = b?.admin === true && (await currentAdmin())?.role === "owner";
    const found = await findUsable(str(b?.code, 40), use, {
      email: str(b?.email, 200).toLowerCase() || undefined,
      admin,
    });
    if (!found.ok) return fail(400, found.error);
    const rule = ruleOf(found.row);
    return json({ code: found.row.code, label: ruleLabel(rule), rule });
  } catch (error) {
    console.error("[discount check]", error);
    return fail(503, "Codes can't be checked right now. Please try again.");
  }
}
