import { sessionById } from "@/lib/bookingConfig";
import { formatTime } from "@/lib/bookingTimes";
import type { Receipt, ReceiptLine } from "@/lib/documents";
import { priceOf, shortDate, type AdminBooking, type Client } from "./data";

/** A receipt for one of the admin's sample bookings, made from the
 *  sample data itself (they aren't in the database), so the preview
 *  shows what a real client's receipt looks like. Marked as a test. */
export function sampleReceipt(
  b: AdminBooking,
  cl: Client | undefined,
  today: string,
  // The studio's area, as set in Settings.
  area: string,
): Receipt {
  const s = sessionById(b.sessionId);
  const price = priceOf(b);
  const payments: ReceiptLine[] = [];
  if (b.depositPaid > 0) {
    payments.push({
      on: b.bookedOn,
      label: b.depositPaid >= price ? "Paid in full" : "Deposit",
      method: b.depositMethod ?? "Card (online, Square)",
      amount: b.depositPaid,
    });
  }
  if (b.balance) {
    payments.push({
      on: b.balance.on,
      label: "Balance",
      method: b.balance.method,
      amount: price - b.depositPaid,
    });
  }
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);
  const cancelled = b.status === "cancelled" || b.status === "no-show";
  const child = b.child ?? (b.sessionId === "babies" ? cl?.child : undefined);
  return {
    number: `A4W-SAMPLE${b.id.replace(/\W/g, "").toUpperCase()}`,
    issued: today,
    client: { name: cl?.name ?? "Client", email: cl?.email ?? "" },
    session: s ? `${s.group}: ${s.name}` : b.sessionId,
    forChild: child?.name ?? null,
    when: `${shortDate(b.day, true)} at ${formatTime(b.start)}`,
    location:
      b.location === "zoom" ? "Online (Zoom)" : area,
    status:
      b.status === "cancelled"
        ? "Cancelled"
        : b.status === "no-show"
          ? "Missed"
          : b.status === "completed"
            ? "Done"
            : "Booked",
    price,
    payments,
    paid,
    due: cancelled ? 0 : Math.max(0, price - paid),
    testMode: true,
  };
}
