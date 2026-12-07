import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Small helpers shared by the admin's API routes. */

/** A JSON reply that browsers and CDNs never store. */
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/** An error reply, with a message that's safe to show on screen. */
export const fail = (status: number, error: string) => json({ error }, status);

/** The site's own address as the visitor sees it, e.g. https://example.com. */
export function siteOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
    url.protocol.replace(":", "");
  return `${proto}://${host}`;
}

export const isHttps = (request: Request) =>
  siteOrigin(request).startsWith("https://");

/** True unless the browser says this request was sent by another site.
 *  Guards the routes that change something against cross-site requests
 *  that would ride along on the sign-in cookie. */
export function sameOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = request.headers.get("origin");
  if (!origin) return true; // Not a browser: no cookie rides along.
  try {
    return new URL(origin).host === new URL(siteOrigin(request)).host;
  } catch {
    return false;
  }
}

/** Compares two secrets without giving away, by how long it takes, how
 *  much of a wrong one was right. */
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
