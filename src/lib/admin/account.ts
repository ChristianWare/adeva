import "server-only";
import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import bcrypt from "bcryptjs";
import { isEmail } from "@/lib/bookingRequest";
import { db } from "@/lib/db";
import { changedEmail, codeEmail, resetEmail } from "@/lib/email/account";
import { sendEmail } from "@/lib/email/send";
import { MIN_PASSWORD } from "./passwordRules";

/** A login's email and password, from the admin. Changing either needs a
 *  code emailed to the login's email: a new email gets the code itself
 *  (so it's proven to be hers), and a new password needs the current one
 *  and a code sent to the saved email. "Forgot password?" emails a link
 *  instead. Codes work for 10 minutes and links for 30, once each, and 5
 *  wrong codes end one. A changed password signs out every other device. */

export { MIN_PASSWORD };
const CODE_MINUTES = 10;
const RESET_MINUTES = 30;
const MAX_TRIES = 5;
/** Between two codes for the same thing, and the most in an hour. */
const RESEND_SECONDS = 30;
const MAX_PER_HOUR = 5;

type Purpose = "email" | "password" | "reset";
type Result<T = object> =
  ({ ok: true } & T) | { ok: false; status: number; error: string };

const bad = (error: string, status = 400) =>
  ({ ok: false, status, error }) as const;

/** Codes and link keys are kept only as this. */
function hashOf(purpose: Purpose, value: string) {
  return createHmac("sha256", process.env.SESSION_SECRET ?? "")
    .update(`${purpose}:${value}`)
    .digest("hex");
}

const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** What's wrong with a new password, or "". */
export function passwordProblem(password: string, username: string) {
  if (password.length < MIN_PASSWORD) {
    return `Use at least ${MIN_PASSWORD} characters.`;
  }
  if (password.length > 200) return "That password is too long.";
  if (password.toLowerCase().includes(username.toLowerCase())) {
    return "Don't put your username in the password.";
  }
  return "";
}

/** Too soon (or too often) for another code? */
async function tooSoon(userId: string, purpose: Purpose, now: Date) {
  const recent = await db.adminCode.findMany({
    where: {
      userId,
      purpose,
      createdAt: { gt: new Date(now.getTime() - 3_600_000) },
    },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (recent.length >= MAX_PER_HOUR) {
    return "Too many codes this hour. Please try again later.";
  }
  const last = recent[0]?.createdAt;
  if (last && now.getTime() - last.getTime() < RESEND_SECONDS * 1000) {
    return "A code was just sent. Wait a moment before asking for another.";
  }
  return "";
}

/** Makes a 6-digit code for a login (the earlier one stops working). */
async function newCode(
  userId: string,
  purpose: "email" | "password",
  payload: string,
  now: Date,
) {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // Earlier unused codes for this go; the rows from the last hour stay
  // as the count for tooSoon(), expired.
  await db.adminCode.updateMany({
    where: { userId, purpose, expiresAt: { gt: now } },
    data: { expiresAt: now },
  });
  await db.adminCode.create({
    data: {
      userId,
      purpose,
      hash: hashOf(purpose, code),
      payload,
      expiresAt: new Date(now.getTime() + CODE_MINUTES * 60_000),
    },
  });
  return code;
}

/** Checks a code typed in: the payload it confirms, or why not. */
async function redeemCode(
  userId: string,
  purpose: "email" | "password",
  typed: string,
  now: Date,
): Promise<Result<{ payload: string }>> {
  const code = typed.replace(/\D/g, "");
  const row = await db.adminCode.findFirst({
    where: { userId, purpose, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
  });
  if (!row || row.tries >= MAX_TRIES) {
    return bad("That code has run out. Ask for a new one.");
  }
  if (code.length !== 6 || !same(row.hash, hashOf(purpose, code))) {
    await db.adminCode.update({
      where: { id: row.id },
      data: { tries: { increment: 1 } },
    });
    return bad(
      row.tries + 1 >= MAX_TRIES
        ? "That code isn't right, and it has now stopped working. Ask for a new one."
        : "That code isn't right. Check the email and try again.",
    );
  }
  await db.adminCode.deleteMany({ where: { userId, purpose } });
  return { ok: true, payload: row.payload ?? "" };
}

const whenAZ = (d: Date) =>
  d.toLocaleString("en-US", {
    timeZone: "America/Phoenix",
    dateStyle: "medium",
    timeStyle: "short",
  });

/* ---------- What Settings shows ---------- */

export async function accountOf(userId: string) {
  const u = await db.adminUser.findUnique({ where: { id: userId } });
  return u
    ? { username: u.username, name: u.name, email: u.email ?? "" }
    : null;
}

/* ---------- The login's email ---------- */

/** Sends a code to a new email for this login. */
export async function startEmail(
  userId: string,
  typed: string,
  now = new Date(),
): Promise<Result> {
  const email = typed.trim().toLowerCase().slice(0, 200);
  if (!isEmail(email)) return bad("Please check the email address.");
  const user = await db.adminUser.findUnique({ where: { id: userId } });
  if (!user) return bad("Not signed in.", 401);
  if (user.email === email) return bad("That's already the email on file.");
  const taken = await db.adminUser.findUnique({ where: { email } });
  if (taken) return bad("Another login already uses that email.");
  const wait = await tooSoon(userId, "email", now);
  if (wait) return bad(wait, 429);
  const code = await newCode(userId, "email", email, now);
  const sent = await sendEmail(codeEmail(email, user.name, code, "email"));
  if (!sent)
    return bad("The code couldn't be emailed just now. Please try again.", 503);
  return { ok: true };
}

/** Saves the email once its code is typed in. */
export async function confirmEmail(
  userId: string,
  typed: string,
  now = new Date(),
): Promise<Result<{ email: string }>> {
  const used = await redeemCode(userId, "email", typed, now);
  if (!used.ok) return used;
  const taken = await db.adminUser.findUnique({
    where: { email: used.payload },
  });
  if (taken && taken.id !== userId) {
    return bad("Another login already uses that email.");
  }
  await db.adminUser.update({
    where: { id: userId },
    data: { email: used.payload },
  });
  return { ok: true, email: used.payload };
}

/* ---------- Changing the password ---------- */

/** Checks the current password, then emails a code to confirm the new
 *  one. The new password is kept (hashed) with the code until then. */
export async function startPassword(
  userId: string,
  current: string,
  next: string,
  now = new Date(),
): Promise<Result<{ email: string }>> {
  const user = await db.adminUser.findUnique({ where: { id: userId } });
  if (!user) return bad("Not signed in.", 401);
  if (!user.email) {
    return bad("Add your email first, so the code has somewhere to go.");
  }
  if (!(await bcrypt.compare(current, user.passwordHash))) {
    return bad("Your current password isn't right.");
  }
  const problem = passwordProblem(next, user.username);
  if (problem) return bad(problem);
  if (await bcrypt.compare(next, user.passwordHash)) {
    return bad("That's your password now. Choose a new one.");
  }
  const wait = await tooSoon(userId, "password", now);
  if (wait) return bad(wait, 429);
  const code = await newCode(
    userId,
    "password",
    await bcrypt.hash(next, 12),
    now,
  );
  const sent = await sendEmail(
    codeEmail(user.email, user.name, code, "password"),
  );
  if (!sent)
    return bad("The code couldn't be emailed just now. Please try again.", 503);
  return { ok: true, email: user.email };
}

type SessionUser = {
  id: string;
  username: string;
  name: string;
  role: "OWNER" | "SUPPORT";
  sessionVersion: number;
};

/** Sets the new password once its code is typed in. Every other device
 *  is signed out; the caller signs this one in again. */
export async function confirmPassword(
  userId: string,
  typed: string,
  now = new Date(),
): Promise<Result<{ user: SessionUser }>> {
  const used = await redeemCode(userId, "password", typed, now);
  if (!used.ok) return used;
  const user = await setPassword(userId, used.payload, now);
  return { ok: true, user };
}

async function setPassword(userId: string, passwordHash: string, now: Date) {
  const user = await db.adminUser.update({
    where: { id: userId },
    data: { passwordHash, sessionVersion: { increment: 1 } },
  });
  // A lock from wrong guesses ends with the new password.
  await db.loginThrottle.deleteMany({ where: { key: user.username } });
  if (user.email) {
    await sendEmail(changedEmail(user.email, user.name, whenAZ(now)));
  }
  return user;
}

/* ---------- Forgot password ---------- */

/** Emails a link to set a new password, when the username or email typed
 *  belongs to a login with an email. The answer is the same either way,
 *  so it never says which logins exist. */
export async function startReset(
  typed: string,
  origin: string,
  now = new Date(),
) {
  const who = typed.trim().toLowerCase().slice(0, 200);
  if (!who) return;
  const user = await db.adminUser.findFirst({
    where: { OR: [{ username: who }, { email: who }] },
  });
  if (!user?.email) return;
  if (await tooSoon(user.id, "reset", now)) return;
  const key = randomBytes(32).toString("base64url");
  await db.adminCode.updateMany({
    where: { userId: user.id, purpose: "reset", expiresAt: { gt: now } },
    data: { expiresAt: now },
  });
  await db.adminCode.create({
    data: {
      userId: user.id,
      purpose: "reset",
      hash: hashOf("reset", key),
      expiresAt: new Date(now.getTime() + RESET_MINUTES * 60_000),
    },
  });
  await sendEmail(
    resetEmail(
      user.email,
      user.name,
      `${origin}/login/reset?key=${encodeURIComponent(key)}`,
    ),
  );
}

async function resetRow(key: string, now: Date) {
  if (!key || key.length > 100) return null;
  return db.adminCode.findFirst({
    where: {
      purpose: "reset",
      hash: hashOf("reset", key),
      expiresAt: { gt: now },
    },
    include: { user: { select: { username: true, name: true } } },
  });
}

/** Whether a reset link still works, and whose it is. */
export async function checkReset(key: string, now = new Date()) {
  const row = await resetRow(key, now);
  return row ? { username: row.user.username, name: row.user.name } : null;
}

/** Sets a new password from a reset link. */
export async function finishReset(
  key: string,
  next: string,
  now = new Date(),
): Promise<Result> {
  const row = await resetRow(key, now);
  if (!row) {
    return bad(
      "This link has run out or was already used. Ask for a new one from the sign-in page.",
      410,
    );
  }
  const problem = passwordProblem(next, row.user.username);
  if (problem) return bad(problem);
  await db.adminCode.deleteMany({
    where: { userId: row.userId, purpose: "reset" },
  });
  await setPassword(row.userId, await bcrypt.hash(next, 12), now);
  return { ok: true };
}
