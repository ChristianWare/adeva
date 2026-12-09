import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { ticketPayments } from "@/lib/ticketOrders";

/** Ticket payments, for the admin's Payments page. */
export async function GET() {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (!dbConfigured()) return json({ payments: [] });
    return json({ payments: await ticketPayments() });
  } catch (error) {
    console.error("[admin tickets]", error);
    return fail(503, "The admin can't reach its database right now.");
  }
}
