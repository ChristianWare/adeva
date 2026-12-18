import { connection } from "next/server";
import { fail, json, sameOrigin } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { centsLabel } from "@/lib/tickets";
import { db, dbConfigured } from "@/lib/db";

/** What came in since this person last signed in (or last tapped "Mark
 *  all as seen"), for the Today page. The bookings themselves are already
 *  in the admin; this adds when to count from and the event sign-ups.
 *  POST marks everything as seen. */

export type NewSignup = {
  id: string;
  eventId: string;
  title: string;
  name: string;
  quantity: number;
  paid: string;
  testMode: boolean;
  at: string;
};

/** Someone who has never signed in before sees the last week. */
const FIRST_LOOK_DAYS = 7;

export async function GET() {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return json({ since: null, signups: [] });

    const user = await db.adminUser.findUnique({
      where: { id: me.id },
      select: { newSince: true },
    });
    const since =
      user?.newSince ?? new Date(Date.now() - FIRST_LOOK_DAYS * 86_400_000);

    const orders = await db.ticketOrder.findMany({
      where: {
        status: "paid",
        createdAt: { gt: since },
        event: { deletedAt: null },
        // People Dionna added herself aren't news to her.
        environment: { not: "admin" },
      },
      include: { event: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    const signups: NewSignup[] = orders.map((o) => ({
      id: o.id,
      eventId: o.eventId,
      title: o.event.title,
      name: o.name,
      quantity: o.quantity,
      paid: o.amountCents > 0 ? centsLabel(o.amountCents) : "Free",
      testMode: o.environment === "sandbox" && o.amountCents > 0,
      at: o.createdAt.toISOString(),
    }));
    return json({ since: since.toISOString(), signups });
  } catch (error) {
    console.error("[admin new]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}

export async function POST(request: Request) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
    const now = new Date();
    await db.adminUser.update({
      where: { id: me.id },
      data: { newSince: now },
    });
    return json({ since: now.toISOString() });
  } catch (error) {
    console.error("[admin new seen]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
