import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/admin/token";

/** Runs before the admin and the sign-in page load.
 *
 *  - /admin without a valid sign-in cookie goes to /login.
 *  - /login with a valid cookie goes straight to /admin.
 *
 *  This is the quick first check (it only reads the cookie). Everything
 *  that reads or changes real data checks again, against the database, in
 *  its own API route. */
export async function proxy(request: NextRequest) {
  const session = await verifySession(
    request.cookies.get(SESSION_COOKIE)?.value,
  );
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && !session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  if (pathname === "/login" && session) {
    return NextResponse.redirect(new URL("/admin", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
};
