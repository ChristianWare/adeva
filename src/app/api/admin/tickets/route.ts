import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { db, dbConfigured } from "@/lib/db";
import { keptPayment } from "@/lib/moneyRows";
import { ticketPayments } from "@/lib/ticketOrders";

/** The payments the Payments page can't read off the bookings: event
 *  tickets, and payments kept after their booking, client or event was
 *  deleted for good. */
export async function GET() {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return json({ payments: [] });
    const [tickets, kept] = await Promise.all([
      ticketPayments(),
      db.keptPayment.findMany({ orderBy: { date: "desc" } }),
    ]);
    return json({ payments: [...tickets, ...kept.map(keptPayment)] });
  } catch (error) {
    console.error("[admin tickets]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
