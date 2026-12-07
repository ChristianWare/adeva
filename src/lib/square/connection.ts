import "server-only";
import type { SquareConnection } from "@prisma/client";
import { db } from "@/lib/db";
import { listLocations, retrieveMerchant } from "./api";
import {
  SQUARE_SCOPES,
  squareSetup,
  type SquareEnv,
  type SquareSetup,
} from "./config";
import { open, seal } from "./crypto";
import { SquareError } from "./http";
import { exchangeCode, refreshTokens, revokeAccess } from "./oauth";
import type { PublicConnection, SquareLocation } from "./types";

/** The Square account connected in Settings: saving it, keeping its access
 *  fresh, checking it still works, and taking it away.
 *
 *  Code that needs to call Square for a payment asks `getSquareAccess()`
 *  and nothing else. The tokens never leave this file unencrypted except
 *  through that one function. */

/** Square's access tokens last 30 days, and Square asks apps to renew them
 *  every 7 days or less. We renew once a token is 6 days old. */
const RENEW_AFTER_MS = 6 * 24 * 60 * 60 * 1000;

const isStale = (row: SquareConnection, now = Date.now()) =>
  now - row.refreshedAt.getTime() > RENEW_AFTER_MS;

const locationsOf = (row: SquareConnection) =>
  (Array.isArray(row.locations) ? row.locations : []) as SquareLocation[];

export function toPublic(row: SquareConnection): PublicConnection {
  return {
    businessName: row.businessName,
    status: row.status === "revoked" ? "revoked" : "active",
    locations: locationsOf(row),
    locationId: row.locationId,
    connectedAt: row.connectedAt.toISOString(),
    connectedBy: row.connectedBy,
    refreshedAt: row.refreshedAt.toISOString(),
    expiresAt: row.expiresAt.toISOString(),
    lastCheckedAt: row.lastCheckedAt?.toISOString() ?? null,
    lastError: row.lastError,
  };
}

/** Unlocks a saved token. Null means it can't be read, which only happens
 *  if SQUARE_TOKEN_KEY was changed after the account was connected. */
function unlock(sealed: string) {
  try {
    return open(sealed);
  } catch {
    return null;
  }
}

const GONE = "Square says this site no longer has access.";
const UNREADABLE =
  "The saved access can't be read, which happens when the site's encryption key is changed.";

/** With the tokens unreadable the connection is useless, so it's shown
 *  the same way as one Square took away: connect again. */
function markUnreadable(env: SquareEnv) {
  return db.squareConnection.update({
    where: { environment: env },
    data: { status: "revoked", lastError: UNREADABLE },
  });
}

/** A location payments can be taken under. */
const usable = (l: SquareLocation) => l.active && l.cards;

export function getConnection(env: SquareEnv) {
  return db.squareConnection.findUnique({ where: { environment: env } });
}

/** Finishes connecting: swaps Square's one-time code for tokens, reads the
 *  account's name and locations, and saves it all (tokens encrypted). */
export async function connect(setup: SquareSetup, code: string, by: string) {
  const tokens = await exchangeCode(setup, code);
  const [merchant, locations] = await Promise.all([
    retrieveMerchant(setup.env, tokens.accessToken, tokens.merchantId),
    listLocations(setup.env, tokens.accessToken),
  ]);

  // Keep the location already chosen when the same account reconnects.
  // Otherwise start with the account's main location.
  const before = await getConnection(setup.env);
  const kept =
    before?.merchantId === tokens.merchantId
      ? locations.find((l) => l.id === before.locationId && usable(l))
      : undefined;
  const location =
    kept ??
    locations.find((l) => l.id === merchant.mainLocationId && usable(l)) ??
    locations.find(usable);

  const now = new Date();
  const data = {
    merchantId: tokens.merchantId,
    businessName: merchant.businessName,
    accessToken: seal(tokens.accessToken),
    refreshToken: seal(tokens.refreshToken),
    expiresAt: tokens.expiresAt,
    refreshedAt: now,
    scopes: SQUARE_SCOPES.join(" "),
    locations,
    locationId: location?.id ?? null,
    status: "active",
    lastCheckedAt: now,
    lastError: null,
    connectedBy: by,
    connectedAt: now,
  };
  return db.squareConnection.upsert({
    where: { environment: setup.env },
    create: { environment: setup.env, ...data },
    update: data,
  });
}

/** True unless Square refuses the access token we hold. Used to settle
 *  whether access is really gone when a renewal is turned down. */
async function stillWorks(env: SquareEnv, row: SquareConnection) {
  const accessToken = unlock(row.accessToken);
  if (!accessToken) return false;
  try {
    await listLocations(env, accessToken);
    return true;
  } catch (error) {
    return !(error instanceof SquareError && error.unauthorized);
  }
}

/** Gets a new access token and saves it. If Square turns the renewal down
 *  and also refuses the token we hold, the connection is marked as removed.
 *  If Square just can't be reached, or the held token still works, the
 *  problem is noted and the held token stays in use. */
export async function renew(setup: SquareSetup, row: SquareConnection) {
  const refreshToken = unlock(row.refreshToken);
  if (!refreshToken) return markUnreadable(setup.env);
  try {
    const tokens = await refreshTokens(setup, refreshToken);
    return await db.squareConnection.update({
      where: { environment: row.environment },
      data: {
        accessToken: seal(tokens.accessToken),
        refreshToken: seal(tokens.refreshToken),
        expiresAt: tokens.expiresAt,
        refreshedAt: new Date(),
        status: "active",
        lastError: null,
      },
    });
  } catch (error) {
    const refused = error instanceof SquareError && !error.temporary;
    if (error instanceof SquareError) {
      console.warn(
        `[square renew] ${error.status} ${error.code}: ${error.message}`,
      );
    } else {
      console.error("[square renew]", error);
    }
    const gone = refused && !(await stillWorks(setup.env, row));
    return db.squareConnection.update({
      where: { environment: row.environment },
      data: {
        status: gone ? "revoked" : row.status,
        lastError: gone
          ? GONE
          : refused
            ? "Square didn't renew this site's access."
            : "Square couldn't be reached to renew access.",
      },
    });
  }
}

export type SquareAccess = {
  environment: SquareEnv;
  accessToken: string;
  merchantId: string;
  /** The location payments are taken under, once one is chosen. */
  locationId: string | null;
};

/** What payment code needs to call Square for the connected account, or
 *  null when nothing usable is connected. Renews the token first if it's
 *  due, so callers never have to think about expiry. */
export async function getSquareAccess(): Promise<SquareAccess | null> {
  const setup = squareSetup();
  if (!setup.ready) return null;

  let row = await getConnection(setup.env);
  if (!row || row.status !== "active") return null;
  if (isStale(row)) row = await renew(setup, row);
  if (row.status !== "active" || row.expiresAt.getTime() <= Date.now()) {
    return null;
  }

  const accessToken = unlock(row.accessToken);
  if (!accessToken) {
    await markUnreadable(setup.env);
    return null;
  }

  return {
    environment: setup.env,
    accessToken,
    merchantId: row.merchantId,
    locationId: row.locationId,
  };
}

export type CheckResult =
  | { ok: true; connection: PublicConnection }
  | { ok: false; reason: "none" | "revoked" | "unreachable" };

/** Asks Square for the account's locations, which proves the connection
 *  works and refreshes the location list at the same time. */
export async function checkConnection(
  setup: SquareSetup,
): Promise<CheckResult> {
  let row = await getConnection(setup.env);
  if (!row) return { ok: false, reason: "none" };

  let accessToken = unlock(row.accessToken);
  if (!accessToken) {
    await markUnreadable(setup.env);
    return { ok: false, reason: "revoked" };
  }

  let locations: SquareLocation[];
  try {
    locations = await listLocations(setup.env, accessToken);
  } catch (first) {
    if (!(first instanceof SquareError)) throw first;
    if (!first.unauthorized) {
      await db.squareConnection.update({
        where: { environment: setup.env },
        data: {
          lastCheckedAt: new Date(),
          lastError: "Square couldn't be reached.",
        },
      });
      return { ok: false, reason: "unreachable" };
    }
    // Square refused the token. A fresh one settles whether access was
    // really taken away or the token had just run out.
    row = await renew(setup, row);
    if (row.status !== "active") return { ok: false, reason: "revoked" };
    if (row.lastError) return { ok: false, reason: "unreachable" };
    accessToken = unlock(row.accessToken);
    if (!accessToken) {
      await markUnreadable(setup.env);
      return { ok: false, reason: "revoked" };
    }
    try {
      locations = await listLocations(setup.env, accessToken);
    } catch (second) {
      if (!(second instanceof SquareError)) throw second;
      const revoked = second.unauthorized;
      await db.squareConnection.update({
        where: { environment: setup.env },
        data: {
          status: revoked ? "revoked" : row.status,
          lastCheckedAt: new Date(),
          lastError: revoked ? GONE : "Square couldn't be reached.",
        },
      });
      return { ok: false, reason: revoked ? "revoked" : "unreachable" };
    }
  }

  const saved = await db.squareConnection.update({
    where: { environment: setup.env },
    data: {
      locations,
      status: "active",
      lastCheckedAt: new Date(),
      lastError: null,
    },
  });
  return { ok: true, connection: toPublic(saved) };
}

/** Sets the location payments are taken under. Returns null if the id
 *  isn't one of the account's usable locations. */
export async function chooseLocation(env: SquareEnv, locationId: string) {
  const row = await getConnection(env);
  if (!row) return null;
  if (!locationsOf(row).some((l) => l.id === locationId && usable(l))) {
    return null;
  }
  return db.squareConnection.update({
    where: { environment: env },
    data: { locationId },
  });
}

/** Takes this site's access away at Square, then forgets the tokens. If
 *  Square can't be reached the connection is left alone, so "Disconnect"
 *  never leaves access behind at Square without saying so. */
export async function disconnect(setup: SquareSetup) {
  const row = await getConnection(setup.env);
  if (!row) return;
  try {
    await revokeAccess(setup, row.merchantId);
  } catch (error) {
    // A refusal means the access is already gone at Square's end.
    if (!(error instanceof SquareError) || error.temporary) throw error;
  }
  await db.squareConnection.delete({ where: { environment: setup.env } });
}

/** For the daily job: renews the token if it's due. */
export async function renewIfDue(setup: SquareSetup) {
  const row = await getConnection(setup.env);
  if (!row) return "none" as const;
  if (row.status !== "active") return "revoked" as const;
  if (!isStale(row)) return "fresh" as const;
  const after = await renew(setup, row);
  if (after.status !== "active") return "revoked" as const;
  return after.lastError ? ("failed" as const) : ("renewed" as const);
}
