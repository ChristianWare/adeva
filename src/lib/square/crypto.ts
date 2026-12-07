import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { tokenKey } from "./config";

/** Locks the Square tokens before they go in the database, and unlocks
 *  them when the site needs to call Square. AES-256-GCM, with the key in
 *  SQUARE_TOKEN_KEY: someone who got a copy of the database alone could
 *  not use what's in it. */

const VERSION = "v1";

function key() {
  const k = tokenKey();
  if (!k) throw new Error("SQUARE_TOKEN_KEY is not set up");
  return k;
}

export function seal(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [VERSION, iv, cipher.getAuthTag(), data]
    .map((part) =>
      typeof part === "string" ? part : part.toString("base64url"),
    )
    .join(".");
}

/** Throws if the text was changed, or was locked with a different key. */
export function open(sealed: string): string {
  const [version, iv, tag, data] = sealed.split(".");
  if (version !== VERSION || !iv || !tag || !data) {
    throw new Error("Not a sealed value");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key(),
    Buffer.from(iv, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(data, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}
