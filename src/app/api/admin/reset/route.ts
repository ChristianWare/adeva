import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { checkReset, finishReset, startReset } from "@/lib/admin/account";
import { dbConfigured } from "@/lib/db";

/** "Forgot password?" on the sign-in page (lib/admin/account.ts). Needs
 *  no sign-in: asking for a link always gets the same answer, and only
 *  the link emailed to the login's own email can set a new password. */

export async function GET(request: Request) {
  await connection();
  if (!dbConfigured()) return fail(503, "The admin isn't set up yet.");
  const key = new URL(request.url).searchParams.get("key") ?? "";
  try {
    const who = await checkReset(key);
    return who ? json({ name: who.name }) : fail(410, "This link has run out.");
  } catch (error) {
    console.error("[admin reset check]", error);
    return fail(503, "That didn't work just now. Please try again.");
  }
}

export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  if (!dbConfigured()) return fail(503, "The admin isn't set up yet.");
  try {
    const b = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    const str = (v: unknown, max: number) =>
      typeof v === "string" ? v.slice(0, max) : "";
    if (b?.action === "request") {
      await startReset(str(b.who, 200), siteOrigin(request));
      return json({ ok: true });
    }
    if (b?.action === "finish") {
      const r = await finishReset(str(b.key, 120), str(b.password, 201));
      return r.ok ? json({ ok: true }) : fail(r.status, r.error);
    }
    return fail(400, "Something went wrong. Please try again.");
  } catch (error) {
    console.error("[admin reset]", error);
    return fail(503, "That didn't work just now. Please try again.");
  }
}
