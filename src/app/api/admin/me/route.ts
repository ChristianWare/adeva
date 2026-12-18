import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";

/** Who is signed in. The admin's frame asks this when it loads. */
export async function GET() {
  // Wait for a real request. Without this, the build tries to run the
  // handler ahead of time, where there are no cookies to read.
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    return json({
      user: {
        username: me.username,
        name: me.name,
        role: me.role,
        title: me.title ?? null,
      },
    });
  } catch (error) {
    console.error("[admin me]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
