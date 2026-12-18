import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { currentAdmin, roleOf } from "@/lib/admin/session";
import { db } from "@/lib/db";

/** The logins that exist, for the "Who can sign in" card in Settings. */
export async function GET() {
  // Wait for a real request. Without this, the build tries to run the
  // handler ahead of time, where there are no cookies to read.
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    const users = await db.adminUser.findMany({
      orderBy: { createdAt: "asc" },
    });
    return json({
      users: users.map((u) => ({
        username: u.username,
        name: u.name,
        role: roleOf(u),
        title: u.title,
      })),
    });
  } catch (error) {
    console.error("[admin users]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
