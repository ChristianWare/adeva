import { fail, isHttps, json, sameOrigin } from "@/lib/admin/http";
import { attemptLogin } from "@/lib/admin/login";
import { roleOf, startSession } from "@/lib/admin/session";
import { sessionConfigured } from "@/lib/admin/token";
import { dbConfigured } from "@/lib/db";

/** Sign in to the admin. The username and password are checked here, on
 *  the server, against the hashed passwords in the database. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  if (!dbConfigured() || !sessionConfigured()) {
    return fail(503, "The admin isn't set up yet. Ask your site support.");
  }

  const body = (await request.json().catch(() => null)) as {
    username?: unknown;
    password?: unknown;
  } | null;
  const username = typeof body?.username === "string" ? body.username : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!username.trim() || !password || password.length > 200) {
    return fail(400, "Enter your username and password.");
  }

  try {
    const result = await attemptLogin(username, password);
    if (!result.ok) {
      return result.reason === "locked"
        ? fail(
            429,
            `Too many tries. Wait ${result.minutes} minute${result.minutes === 1 ? "" : "s"} and try again.`,
          )
        : fail(401, "That username and password don't match. Try again.");
    }
    await startSession(result.user, isHttps(request));
    return json({
      user: {
        username: result.user.username,
        name: result.user.name,
        role: roleOf(result.user),
      },
    });
  } catch (error) {
    console.error("[admin login]", error);
    return fail(503, "Signing in isn't working right now. Try again soon.");
  }
}
