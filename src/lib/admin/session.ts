import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import type { AdminUser, Role } from "./auth";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  signSession,
  verifySession,
} from "./token";

/** Signing in and out, and finding out who is asking. */

export type SignedInAdmin = AdminUser & { id: string };

type UserRow = {
  id: string;
  username: string;
  name: string;
  role: "OWNER" | "SUPPORT";
  sessionVersion: number;
};

export const roleOf = (row: { role: "OWNER" | "SUPPORT" }): Role =>
  row.role === "OWNER" ? "owner" : "support";

export async function startSession(user: UserRow, secure: boolean) {
  const token = await signSession({
    sub: user.id,
    username: user.username,
    name: user.name,
    role: roleOf(user),
    v: user.sessionVersion,
  });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure,
    // "lax" so the cookie is still sent when Square sends the owner back.
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in admin, checked against the database on every call, so a
 *  removed login or a changed password stops working at once. Null if
 *  nobody is signed in. */
export async function currentAdmin(): Promise<SignedInAdmin | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const claims = await verifySession(token);
  if (!claims) return null;

  const user = await db.adminUser.findUnique({ where: { id: claims.sub } });
  if (!user || user.sessionVersion !== claims.v) return null;

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: roleOf(user),
    title: user.title,
  };
}
