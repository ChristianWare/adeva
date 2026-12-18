import { NextResponse, type NextRequest } from "next/server";
import { safeEqual, siteOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { SQUARE_CALLBACK_PATH, squareSetup } from "@/lib/square/config";
import { connect } from "@/lib/square/connection";
import { STATE_COOKIE } from "@/lib/square/state";
import { record } from "@/lib/history";

/** Where Square sends the owner after its Allow page. This address is the
 *  Redirect URL registered in the Square developer console.
 *
 *  On "Allow", Square adds a one-time code, which is swapped for the
 *  account's tokens here, on the server. The result is shown back on the
 *  Settings page. */
export async function GET(request: NextRequest) {
  const origin = siteOrigin(request);
  const params = request.nextUrl.searchParams;
  const expected = request.cookies.get(STATE_COOKIE)?.value;

  const finish = (result: string) => {
    const response = NextResponse.redirect(
      `${origin}/admin/settings?square=${result}`,
    );
    response.cookies.set(STATE_COOKIE, "", {
      path: SQUARE_CALLBACK_PATH,
      maxAge: 0,
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  };

  let me;
  try {
    me = await currentAdmin();
  } catch (error) {
    console.error("[square callback]", error);
    return finish("failed");
  }
  if (!me) return NextResponse.redirect(`${origin}/login`);
  if (me.role !== "owner") return finish("forbidden");

  // "Deny" on Square's page, or Square reporting a problem. Nothing is
  // connected either way, so this needs no further checking.
  if (params.get("error")) {
    return finish(
      params.get("error") === "access_denied" ? "denied" : "failed",
    );
  }

  // The answer has to carry the value this browser was given when it
  // started. Without that check, someone could trick the owner into
  // connecting a Square account that isn't theirs.
  const state = params.get("state");
  if (!expected || !state || !safeEqual(expected, state)) {
    return finish("state");
  }

  const code = params.get("code");
  const setup = squareSetup();
  if (!code || !setup.ready) return finish(setup.ready ? "failed" : "setup");

  try {
    const row = await connect(setup, code, me.name);
    await record(me, {
      area: "settings",
      targetId: "settings",
      label: "Square",
      action: "Connected Square",
    });
    console.info(
      `[square] connected merchant ${row.merchantId} (${setup.env}) by ${me.username}`,
    );
    return finish("connected");
  } catch (error) {
    console.error("[square callback]", error);
    return finish("failed");
  }
}
