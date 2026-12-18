import { connection } from "next/server";
import { fail } from "@/lib/admin/http";
import { dbConfigured } from "@/lib/db";
import { pdfResponse, receiptPdf } from "@/lib/pdf/render";
import { receiptKeyOk } from "@/lib/receiptKey";

/** A receipt as a PDF, with the same key as the receipt page's link. */

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Ctx) {
  await connection();
  try {
    const { id } = await params;
    const url = new URL(request.url);
    if (!receiptKeyOk(id, url.searchParams.get("k"))) {
      return fail(404, "This receipt link isn't working.");
    }
    if (!dbConfigured()) return fail(503, "Receipts aren't set up yet.");
    const pdf = await receiptPdf(id);
    if (!pdf) return fail(404, "This receipt isn't available.");
    return pdfResponse(pdf, url.searchParams.get("view") === "1");
  } catch (error) {
    console.error("[receipt pdf]", error);
    return fail(500, "The PDF couldn't be made just now. Please try again.");
  }
}
