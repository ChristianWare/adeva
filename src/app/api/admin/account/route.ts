import { connection } from "next/server";
import { fail, isHttps, json, sameOrigin } from "@/lib/admin/http";
import {
  accountOf,
  confirmEmail,
  confirmPassword,
  startEmail,
  startPassword,
} from "@/lib/admin/account";
import { currentAdmin, startSession } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { record } from "@/lib/history";

/** The signed-in login's own email and password (Settings > Your login,
 *  lib/admin/account.ts). */

export async function GET() {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  try {
    return json({ account: await accountOf(me.id) });
  } catch (error) {
    console.error("[admin account]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}

const text = (v: unknown, max = 200) =>
  typeof v === "string" ? v.slice(0, max) : "";

export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
  try {
    const b = (await request.json().catch(() => null)) as Record<
      string,
      unknown
    > | null;
    switch (b?.action) {
      case "email-start": {
        const r = await startEmail(me.id, text(b.email));
        return r.ok ? json({ ok: true }) : fail(r.status, r.error);
      }
      case "email-confirm": {
        const r = await confirmEmail(me.id, text(b.code, 20));
        if (!r.ok) return fail(r.status, r.error);
        await record(me, {
          area: "account",
          targetId: me.id,
          label: me.name,
          action: "Changed their sign-in email",
        });
        return json({ email: r.email });
      }
      case "password-start": {
        const r = await startPassword(
          me.id,
          text(b.current, 201),
          text(b.password, 201),
        );
        return r.ok ? json({ email: r.email }) : fail(r.status, r.error);
      }
      case "password-confirm": {
        const r = await confirmPassword(me.id, text(b.code, 20));
        if (!r.ok) return fail(r.status, r.error);
        // Every other device is signed out; this one stays signed in.
        await startSession(r.user, isHttps(request));
        await record(me, {
          area: "account",
          targetId: me.id,
          label: me.name,
          action: "Changed their password",
        });
        return json({ ok: true });
      }
    }
    return fail(400, "Something went wrong. Please try again.");
  } catch (error) {
    console.error("[admin account change]", error);
    return fail(503, "That didn't work just now. Please try again.");
  }
}
