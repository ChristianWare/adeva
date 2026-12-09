import { connection } from "next/server";
import { fail, json, sameOrigin, siteOrigin } from "@/lib/admin/http";
import { dbConfigured } from "@/lib/db";
import {
  buyTickets,
  readTicketRequest,
  ticketStatus,
} from "@/lib/ticketOrders";

/** An event's tickets: how many are left (read fresh, never cached), and
 *  buying them. The price is the event's own, never the browser's. */

type Ctx = { params: Promise<{ id: string }> };

const OFF = { selling: false, priceCents: 0, spots: 0, left: 0, over: false, canPay: false };

export async function GET(_request: Request, { params }: Ctx) {
  await connection();
  if (!dbConfigured()) return json(OFF);
  try {
    return json(await ticketStatus((await params).id));
  } catch (error) {
    console.error("[tickets status]", error);
    return fail(503, "Couldn't check tickets right now.");
  }
}

export async function POST(request: Request, { params }: Ctx) {
  await connection();
  if (!sameOrigin(request)) return fail(403, "That request was refused.");
  if (!dbConfigured()) {
    return fail(503, "Tickets aren't on sale online yet. Please text Dionna.");
  }
  const body = readTicketRequest(await request.json().catch(() => null));
  if (!body) return fail(400, "Something went wrong. Please try again.");
  try {
    const result = await buyTickets((await params).id, body, siteOrigin(request));
    if (!result.ok) {
      return json({ error: result.error, soldOut: result.soldOut ?? false }, result.status);
    }
    return json(result);
  } catch (error) {
    console.error("[tickets]", error);
    return fail(
      500,
      "Something went wrong on our side, and your card wasn't charged. Please try again, or text Dionna.",
    );
  }
}
