import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";

/** Checking a username and password, with a brake on guessing: after
 *  5 wrong tries for a username, that username is locked for 15 minutes.
 *  The count is kept per username typed, whether or not it exists, so the
 *  reply never gives away which usernames are real. */

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

/** Compared against when the username doesn't exist, so a wrong username
 *  takes as long to answer as a wrong password. Matches no password. */
const NO_SUCH_USER =
  "$2b$12$CwTycUXWue0Thq9StjUM0uJ8Jf0Qm1d1QmV0h0vVZ1e8QhXq7mW2K";

export type LoginResult =
  | {
      ok: true;
      user: {
        id: string;
        username: string;
        name: string;
        role: "OWNER" | "SUPPORT";
        sessionVersion: number;
      };
    }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "locked"; minutes: number };

export async function attemptLogin(
  usernameTyped: string,
  password: string,
): Promise<LoginResult> {
  const username = usernameTyped.trim().toLowerCase().slice(0, 64);
  const now = new Date();

  const throttle = await db.loginThrottle.findUnique({
    where: { key: username },
  });
  if (throttle?.lockedUntil && throttle.lockedUntil > now) {
    const minutes = Math.ceil(
      (throttle.lockedUntil.getTime() - now.getTime()) / 60_000,
    );
    return { ok: false, reason: "locked", minutes };
  }

  const user = await db.adminUser.findUnique({ where: { username } });
  const matches = await bcrypt.compare(
    password,
    user?.passwordHash ?? NO_SUCH_USER,
  );

  if (!user || !matches) {
    const fails = (throttle?.fails ?? 0) + 1;
    const locked = fails >= MAX_FAILS;
    const data = {
      fails: locked ? 0 : fails,
      lockedUntil: locked
        ? new Date(now.getTime() + LOCK_MINUTES * 60_000)
        : null,
    };
    await db.loginThrottle.upsert({
      where: { key: username },
      create: { key: username, ...data },
      update: data,
    });
    // Tidy up counts nobody has touched in a day.
    await db.loginThrottle.deleteMany({
      where: { updatedAt: { lt: new Date(now.getTime() - 86_400_000) } },
    });
    return locked
      ? { ok: false, reason: "locked", minutes: LOCK_MINUTES }
      : { ok: false, reason: "invalid" };
  }

  if (throttle) {
    await db.loginThrottle.delete({ where: { key: username } });
  }
  // What's new is counted from the sign-in before this one, unless they
  // marked things as seen since then.
  const before = user.lastLoginAt;
  const newSince =
    before && (!user.newSince || before > user.newSince)
      ? before
      : user.newSince;
  await db.adminUser.update({
    where: { id: user.id },
    data: { lastLoginAt: now, newSince },
  });
  return { ok: true, user };
}
