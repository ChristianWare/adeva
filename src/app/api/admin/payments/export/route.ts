import { connection } from "next/server";
import { fail } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { isTestEnv, sessionById } from "@/lib/bookingConfig";
import { todayAZ } from "@/lib/bookingTimes";
import { db, dbConfigured } from "@/lib/db";

/** Every payment in a month (?period=2026-12) or a year (?period=2026) as
 *  a spreadsheet (CSV) for the accountant: deposits and full payments
 *  taken online, balances taken at the visit (card, cash, Zelle, HSA/FSA)
 *  and event tickets. Square only knows about card payments, so this is
 *  the one place the cash and Zelle ones are listed too. */

type Row = {
  date: string;
  type: string;
  client: string;
  item: string;
  method: string;
  where: string;
  amount: number;
  reference: string;
  test: boolean;
};

const cell = (v: string | number) => {
  const s = String(v);
  // Quote anything with a comma, quote or line break; and stop a
  // spreadsheet from reading a name as a formula.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export async function GET(request: Request) {
  await connection();
  const me = await currentAdmin();
  if (!me) return fail(401, "Not signed in.");
  if (!dbConfigured()) return fail(503, "The database isn't set up yet.");

  const period = new URL(request.url).searchParams.get("period") ?? "";
  if (!/^\d{4}(-\d{2})?$/.test(period)) {
    return fail(400, "Choose a month (2026-12) or a year (2026).");
  }
  const inPeriod = (d: Date) => todayAZ(d).startsWith(period);

  // Wide enough to cover the period in any time zone; filtered exactly
  // (in Arizona time) below.
  const [y, m] = period.split("-").map(Number);
  const from = new Date(Date.UTC(y, m ? m - 1 : 0, 1) - 86_400_000);
  const to = new Date(Date.UTC(m ? y : y + 1, m ? m : 0, 1) + 86_400_000);

  const [bookings, orders] = await Promise.all([
    db.booking.findMany({
      where: {
        // Deleted bookings are left out, as on the Payments page.
        deletedAt: null,
        OR: [
          { paid: { gt: 0 }, createdAt: { gte: from, lt: to } },
          { balancePaidAt: { gte: from, lt: to } },
          { refundedAt: { gte: from, lt: to } },
        ],
      },
      include: { client: { select: { name: true } } },
    }),
    db.ticketOrder.findMany({
      where: {
        status: "paid",
        amountCents: { gt: 0 },
        createdAt: { gte: from, lt: to },
      },
      include: { event: { select: { title: true } } },
    }),
  ]);

  const rows: Row[] = [];
  for (const b of bookings) {
    const s = sessionById(b.sessionId);
    const item = s ? `${s.group}: ${s.name} (${b.day})` : b.sessionId;
    const test = isTestEnv(b.environment);
    if (b.paid > 0 && inPeriod(b.createdAt)) {
      rows.push({
        date: todayAZ(b.createdAt),
        type: b.paid >= b.price ? "Paid in full" : "Deposit",
        client: b.client.name,
        item,
        method: b.payMethod ?? "Card",
        where: b.payMethod ? "In person" : "Online (Square)",
        amount: b.paid,
        reference: b.squarePaymentId ?? b.id,
        test,
      });
    }
    if (b.balancePaidAt && b.balanceMethod && inPeriod(b.balancePaidAt)) {
      rows.push({
        date: todayAZ(b.balancePaidAt),
        type: "Balance",
        client: b.client.name,
        item,
        method: b.balanceMethod,
        where: b.balanceSquareId ? "Online (Square)" : "In person",
        amount: b.price - b.paid,
        reference: b.balanceSquareId ?? b.id,
        test,
      });
    }
    if (b.refunded > 0 && b.refundedAt && inPeriod(b.refundedAt)) {
      rows.push({
        date: todayAZ(b.refundedAt),
        type: "Refund",
        client: b.client.name,
        item,
        method: "Card",
        where: "Back to the card (Square)",
        amount: -b.refunded,
        reference: b.refundIds.join(" ") || b.id,
        test,
      });
    }
  }
  for (const o of orders) {
    if (!inPeriod(o.createdAt)) continue;
    rows.push({
      date: todayAZ(o.createdAt),
      type: "Event tickets",
      client: o.name,
      item: `${o.quantity} × ${o.event.title}`,
      method: "Card",
      where: "Online (Square)",
      amount: o.amountCents / 100,
      reference: o.squarePaymentId ?? o.id,
      test: o.environment === "sandbox",
    });
  }
  rows.sort((a, z) => a.date.localeCompare(z.date));

  const real = rows.filter((r) => !r.test);
  const total = real.reduce((sum, r) => sum + r.amount, 0);
  const lines = [
    [
      "Date",
      "Type",
      "Client",
      "For",
      "Paid by",
      "Taken",
      "Amount (USD)",
      "Reference",
      "Test payment",
    ],
    ...rows.map((r) => [
      r.date,
      r.type,
      r.client,
      r.item,
      r.method,
      r.where,
      r.amount.toFixed(2),
      r.reference,
      r.test ? "Yes (not real money)" : "",
    ]),
    [],
    ["", "", "", "", "", "Total (real payments)", total.toFixed(2), "", ""],
  ];
  const csv = lines.map((l) => l.map(cell).join(",")).join("\r\n");

  return new Response(`\uFEFF${csv}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="Adeva4Wellness payments ${period}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
