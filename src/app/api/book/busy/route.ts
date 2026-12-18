import { connection } from "next/server";
import { fail, json } from "@/lib/admin/http";
import { busyBetween } from "@/lib/bookings";
import { todayAZ } from "@/lib/bookingTimes";
import { dbConfigured } from "@/lib/db";
import { freshSite } from "@/lib/siteSettings";
import { readTimeOff } from "@/lib/timeOff";

/** For the booking page's calendar: times already booked (days and
 *  minutes only, never who booked), the days and times Dionna is away
 *  (without her notes) and her hours as they are right now. */
export async function GET() {
  await connection();
  if (!dbConfigured()) return json({ busy: [], off: [], hours: null });
  try {
    const { hours } = await freshSite();
    const from = todayAZ();
    const [y, m] = from.split("-").map(Number);
    const i = y * 12 + (m - 1) + hours.monthsAhead + 1;
    const to = `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01`;
    const [busy, off] = await Promise.all([
      busyBetween(from, to, hours.gap),
      readTimeOff(),
    ]);
    return json({
      busy,
      off: off.map(({ from, to, start, end }) => ({ from, to, start, end })),
      hours,
    });
  } catch (error) {
    console.error("[book busy]", error);
    return fail(503, "Couldn't load the calendar.");
  }
}
