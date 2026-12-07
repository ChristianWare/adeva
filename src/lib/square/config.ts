import "server-only";

/** How this site talks to Square. Nothing here is secret: the secrets stay
 *  in environment variables and are only read, never written out. */

export type SquareEnv = "sandbox" | "production";

/** Pinned, so Square's replies keep the same shape until we choose to
 *  move to a newer version. */
export const SQUARE_VERSION = "2026-11-18";

/** What the site asks the Square account owner to allow. Square lists
 *  these on its Allow screen. Ask only for what the site uses: adding one
 *  later means the owner has to connect again. */
export const SQUARE_SCOPES = [
  "MERCHANT_PROFILE_READ", // the business name and its locations
  "PAYMENTS_WRITE", // take deposits and ticket payments, and refund them
  "PAYMENTS_READ", // look a payment up
  "CUSTOMERS_WRITE", // add a client to the Square customer list
  "CUSTOMERS_READ",
] as const;

/** Where Square sends the owner back to. Register exactly this path, on
 *  the site's own address, as the Redirect URL in the Square developer
 *  console (OAuth page). */
export const SQUARE_CALLBACK_PATH = "/api/square/oauth/callback";

export function squareEnv(): SquareEnv {
  return process.env.SQUARE_ENVIRONMENT === "production"
    ? "production"
    : "sandbox";
}

export const squareHost = (env: SquareEnv) =>
  env === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";

/** The 32-byte key the tokens are encrypted with, or null if it's missing
 *  or the wrong size. Make one with: openssl rand -base64 32 */
export function tokenKey(): Buffer | null {
  const raw = process.env.SQUARE_TOKEN_KEY;
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  return key.length === 32 ? key : null;
}

export type SquareSetup = {
  env: SquareEnv;
  appId: string;
  secret: string;
  /** What still has to be set up, in plain words. Empty when ready. */
  problems: string[];
  ready: boolean;
};

export function squareSetup(): SquareSetup {
  const env = squareEnv();
  const appId = process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID ?? "";
  const secret = process.env.SQUARE_APPLICATION_SECRET ?? "";
  const problems: string[] = [];

  if (!process.env.DATABASE_URL) problems.push("DATABASE_URL is missing.");
  if (!appId) {
    problems.push("NEXT_PUBLIC_SQUARE_APPLICATION_ID is missing.");
  } else if (appId.startsWith("sandbox-") !== (env === "sandbox")) {
    problems.push(
      env === "sandbox"
        ? "SQUARE_ENVIRONMENT is sandbox, but NEXT_PUBLIC_SQUARE_APPLICATION_ID is a production ID."
        : "SQUARE_ENVIRONMENT is production, but NEXT_PUBLIC_SQUARE_APPLICATION_ID is a sandbox ID.",
    );
  }
  if (!secret) problems.push("SQUARE_APPLICATION_SECRET is missing.");
  if (!tokenKey()) {
    problems.push(
      "SQUARE_TOKEN_KEY is missing or isn't 32 bytes. Make one with: openssl rand -base64 32",
    );
  }

  return { env, appId, secret, problems, ready: problems.length === 0 };
}
