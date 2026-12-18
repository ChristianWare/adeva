import { connection } from "next/server";
import { fail } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { dbConfigured } from "@/lib/db";
import { pdfResponse, signedFormPdf } from "@/lib/pdf/render";

/** A client's signed form as a PDF. It holds health details, so only
 *  the owner's login can download it. */

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Ctx) {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (me.role !== "owner") return fail(403, "Only the owner can open this.");
    if (!dbConfigured()) return fail(503, "The database isn't set up yet.");
    const { id } = await params;
    const pdf = await signedFormPdf(id);
    if (!pdf) return fail(404, "There's no signed form on file.");
    const inline = new URL(request.url).searchParams.get("view") === "1";
    return pdfResponse(pdf, inline);
  } catch (error) {
    console.error("[form pdf]", error);
    return fail(500, "The PDF couldn't be made just now. Please try again.");
  }
}
