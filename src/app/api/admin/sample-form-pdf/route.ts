import { connection } from "next/server";
import { fail } from "@/lib/admin/http";
import { currentAdmin } from "@/lib/admin/session";
import { CONSENT_VERSION, consentLines } from "@/lib/consent";
import type { SignedForm } from "@/lib/documents";
import { pdfResponse, signedFormPdfFrom } from "@/lib/pdf/render";

/** A sample client's signed form as a PDF, for the admin preview: made
 *  from the answers in the link (?f=, base64url JSON, from
 *  lib/admin/sampleForm.ts) with today's wording, and marked as a sample.
 *  Health details, so only the owner. ?view=1 opens it in the browser. */

const text = (v: unknown, max = 200) =>
  typeof v === "string" ? v.slice(0, max) : "";
const list = (v: unknown) =>
  Array.isArray(v) ? v.slice(0, 20).map((x) => text(x, 200)) : [];
const day = (v: unknown) => {
  const s = text(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
};

export async function GET(request: Request) {
  await connection();
  try {
    const me = await currentAdmin();
    if (!me) return fail(401, "Not signed in.");
    if (me.role !== "owner") return fail(403, "Only the owner can open this.");
    const url = new URL(request.url);
    let a: Record<string, unknown> | null = null;
    try {
      a = JSON.parse(
        Buffer.from(url.searchParams.get("f") ?? "", "base64url").toString(
          "utf8",
        ),
      ) as Record<string, unknown>;
    } catch {
      a = null;
    }
    if (!a || typeof a !== "object") {
      return fail(400, "That form link isn't working.");
    }
    const child = (a.child ?? null) as Record<string, unknown> | null;
    const name = text(a.name, 120) || "Sample client";
    const signedOn = day(a.signedOn) || new Date().toISOString().slice(0, 10);
    const f: SignedForm = {
      id: "sample",
      name,
      email: text(a.email),
      phone: text(a.phone, 40),
      child:
        child && text(child.name) && day(child.dob)
          ? { name: text(child.name, 120), dob: day(child.dob) }
          : null,
      intake: {
        dob: day(a.dob),
        address: "",
        occupation: text(a.occupation, 120),
        goals: list(a.goals),
        conditions: list(a.conditions),
        otherCondition: "",
        diagnoses: list(a.diagnoses),
        otherDiagnosis: "",
        medications: text(a.medications, 600),
        allergies: text(a.allergies, 600),
        emName: text(a.emName, 120),
        emRelation: text(a.emRelation, 40),
        emPhone: text(a.emPhone, 40),
        waiver: true,
        photo: a.photo === "yes" ? "yes" : "no",
        signature: name,
        how: "booking",
        version: CONSENT_VERSION,
      },
      signedAt: new Date(`${signedOn}T12:00:00-07:00`).toISOString(),
      consent: consentLines(),
      consentFromToday: false,
      sample: true,
    };
    return pdfResponse(
      await signedFormPdfFrom(f),
      url.searchParams.get("view") === "1",
    );
  } catch (error) {
    console.error("[sample form pdf]", error);
    return fail(500, "The PDF couldn't be made just now. Please try again.");
  }
}
