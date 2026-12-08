import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { busyBetween } from "@/lib/bookings";
import { HOURS } from "@/lib/bookingConfig";
import { todayAZ } from "@/lib/bookingTimes";
import { dbConfigured } from "@/lib/db";

/** Times already booked, for the booking page's calendar: days and
 *  minutes only, never who booked. */
export async function GET() {
  await connection();
  if (!dbConfigured()) return json({ busy: [] });
  try {
    const from = todayAZ();
    const [y, m] = from.split("-").map(Number);
    const i = y * 12 + (m - 1) + HOURS.monthsAhead + 1;
    const to = `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01`;
    return json({ busy: await busyBetween(from, to) });
  } catch (error) {
    console.error("[book busy]", error);
    return fail(503, "Couldn't load the calendar.");
  }
}
