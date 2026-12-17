import "server-only";
import { createHmac } from "node:crypto";
import { safeEqual } from "@/lib/admin/http";

/** A receipt link carries a key made from the booking id and
 *  SESSION_SECRET, so only someone sent the link (the client, by email,
 *  or Dionna, from the admin) can open it. */
function receiptKey(id: string) {
  const secret = process.env.SESSION_SECRET ?? "";
  return createHmac("sha256", secret)
    .update(`receipt:${id}`)
    .digest("base64url")
    .slice(0, 24);
}

export const receiptPath = (id: string) =>
  `/receipt/${encodeURIComponent(id)}?k=${receiptKey(id)}`;

export function receiptKeyOk(id: string, k: unknown) {
  if (!process.env.SESSION_SECRET || typeof k !== "string") return false;
  return safeEqual(k, receiptKey(id));
}
