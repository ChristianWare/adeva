import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { isHttps, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { SQUARE_CALLBACK_PATH, squareSetup } from "@/lib/square/config";
import { authorizeUrl } from "@/lib/square/oauth";
import { STATE_COOKIE } from "@/lib/square/state";

/** "Connect Square": sends the owner to Square's own sign-in and Allow
 *  page. Square sends them back to /api/square/oauth/callback. */
export async function GET(request: Request) {
  const origin = siteOrigin(request);
  const back = (result: string) =>
    NextResponse.redirect(`${origin}/admin/settings?square=${result}`);

  let me;
  try {
    me = await currentAdmin();
  } catch (error) {
    console.error("[square connect]", error);
    return back("failed");
  }
  if (!me) return NextResponse.redirect(`${origin}/login`);
  if (me.role !== "owner") return back("forbidden");

  const setup = squareSetup();
  if (!setup.ready) return back("setup");

  // A one-time value that Square hands back. The callback only accepts an
  // answer that carries the same value as this browser's cookie.
  const state = randomBytes(32).toString("hex");
  const response = NextResponse.redirect(authorizeUrl(setup, state));
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: isHttps(request),
    sameSite: "lax",
    path: SQUARE_CALLBACK_PATH,
    maxAge: 10 * 60,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
