import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import {
  loadReceipt,
  loadSignedForm,
  type Receipt,
  type SignedForm,
} from "@/lib/documents";
import type { Attachment } from "@/lib/email/send";
import ReceiptPdf from "./ReceiptPdf";
import SignedFormPdf from "./SignedFormPdf";
import { registerFonts } from "./theme";
import { primeSite } from "@/lib/siteSettings";

/** Makes the PDFs: for downloading in the admin and from a receipt
 *  link, and for attaching to emails. */

export async function receiptPdf(bookingId: string) {
  const r = await loadReceipt(bookingId);
  return r ? receiptPdfFrom(r) : null;
}

/** A receipt's PDF from its details. */
export async function receiptPdfFrom(r: Receipt) {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  registerFonts();
  const buffer = await renderToBuffer(<ReceiptPdf r={r} />);
  return { buffer, filename: `Adeva4Wellness receipt ${r.number}.pdf` };
}

export async function signedFormPdf(clientId: string) {
  const f = await loadSignedForm(clientId);
  return f ? signedFormPdfFrom(f) : null;
}

/** A signed form's PDF from its details. */
export async function signedFormPdfFrom(f: SignedForm) {
  // Dionna's current details (Settings), for the emails and PDFs.
  await primeSite();
  registerFonts();
  const buffer = await renderToBuffer(<SignedFormPdf f={f} />);
  const name = f.name.replace(/[^\p{L}\p{N} .-]/gu, "").trim();
  return { buffer, filename: `Adeva4Wellness signed form ${name}.pdf` };
}

/** A PDF as an email attachment. Never throws: a PDF that can't be made
 *  is left off, and the email still goes. */
async function attach(
  make: Promise<{ buffer: Buffer; filename: string } | null>,
  what: string,
): Promise<Attachment | null> {
  try {
    const pdf = await make;
    return pdf
      ? { filename: pdf.filename, content: pdf.buffer.toString("base64") }
      : null;
  } catch (error) {
    console.error(`[pdf] Couldn't make the ${what} PDF`, error);
    return null;
  }
}

export const receiptAttachment = (bookingId: string) =>
  attach(receiptPdf(bookingId), "receipt");

export const formAttachment = (clientId: string) =>
  attach(signedFormPdf(clientId), "signed form");

/** A PDF download from a route handler. */
export const pdfResponse = (
  pdf: { buffer: Buffer; filename: string },
  inline = false,
) =>
  new Response(new Uint8Array(pdf.buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${pdf.filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
