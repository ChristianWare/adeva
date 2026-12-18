import { connection } from "next/server";
import { fail } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import type { Receipt, ReceiptLine } from "@/lib/documents";
import { pdfResponse, receiptPdfFrom } from "@/lib/pdf/render";

/** The PDF of a sample booking's receipt, for the admin preview. Sample
 *  bookings aren't in the database, so the link carries the receipt's
 *  details (?r=, base64url JSON); the PDF is always marked as a test.
 *  ?view=1 opens it in the browser instead of downloading it. */

const text = (v: unknown, max = 200) =>
  typeof v === "string" ? v.slice(0, max) : "";
const num = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) ? Math.round(v) : 0;

function readReceipt(b: Record<string, unknown>): Receipt {
  const client = (b.client ?? {}) as Record<string, unknown>;
  const lines = Array.isArray(b.payments) ? b.payments.slice(0, 6) : [];
  return {
    number: text(b.number, 40),
    issued: text(b.issued, 10),
    client: { name: text(client.name, 120), email: text(client.email) },
    session: text(b.session),
    forChild: text(b.forChild, 120) || null,
    when: text(b.when, 80),
    location: text(b.location, 80),
    status: text(b.status, 20),
    price: num(b.price),
    payments: lines.map((l: Record<string, unknown>) => ({
      on: text(l.on, 10),
      label: text(l.label, 40),
      method: text(l.method, 60),
      amount: num(l.amount),
    })) as ReceiptLine[],
    paid: num(b.paid),
    due: num(b.due),
    testMode: true,
  };
}

export async function GET(request: Request) {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    const url = new URL(request.url);
    let data: Record<string, unknown> | null = null;
    try {
      data = JSON.parse(
        Buffer.from(url.searchParams.get("r") ?? "", "base64url").toString(
          "utf8",
        ),
      ) as Record<string, unknown>;
    } catch {
      data = null;
    }
    if (!data || typeof data !== "object") {
      return fail(400, "That receipt link isn't working.");
    }
    return pdfResponse(
      await receiptPdfFrom(readReceipt(data)),
      url.searchParams.get("view") === "1",
    );
  } catch (error) {
    console.error("[sample receipt pdf]", error);
    return fail(500, "The PDF couldn't be made just now. Please try again.");
  }
}
