import "server-only";
import { SignJWT, jwtVerify } from "jose";
import type { Role } from "./auth";

/** The admin's sign-in cookie: a signed token that says who you are. It's
 *  signed with SESSION_SECRET, so it can't be made up or changed in the
 *  browser. This file only signs and checks the token; session.ts sets the
 *  cookie and looks the person up. */

export const SESSION_COOKIE = "adeva_admin";
export const SESSION_DAYS = 7;

const ISSUER = "adeva-admin";

export type SessionClaims = {
  /** The AdminUser id. */
  sub: string;
  username: string;
  name: string;
  role: Role;
  /** The user's sessionVersion when they signed in. */
  v: number;
};

function key() {
  const secret = process.env.SESSION_SECRET;
  // Shorter than this is too easy to guess.
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

export const sessionConfigured = () => key() !== null;

export async function signSession(claims: SessionClaims) {
  const k = key();
  if (!k) throw new Error("SESSION_SECRET is not set");
  return new SignJWT({ ...claims })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(k);
}

/** The claims inside a token, or null if it's missing, changed or expired. */
export async function verifySession(
  token: string | undefined,
): Promise<SessionClaims | null> {
  const k = key();
  if (!k || !token) return null;
  try {
    const { payload } = await jwtVerify(token, k, {
      algorithms: ["HS256"],
      issuer: ISSUER,
    });
    const { sub, username, name, role, v } = payload as Record<string, unknown>;
    if (
      typeof sub !== "string" ||
      typeof username !== "string" ||
      typeof name !== "string" ||
      (role !== "owner" && role !== "support") ||
      typeof v !== "number"
    ) {
      return null;
    }
    return { sub, username, name, role, v };
  } catch {
    return null;
  }
}
