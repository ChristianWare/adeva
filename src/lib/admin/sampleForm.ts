import { toBase64Url } from "./base64url";
import type { Client } from "./data";

/** A sample client's answers, for a sample signed form: the admin's
 *  sample clients aren't in the database, so the link carries what the
 *  form needs (made into a PDF on the server, marked as a sample). */
export function sampleFormLink(c: Client, view: boolean) {
  const answers = {
    name: c.name,
    email: c.email,
    phone: c.phone,
    child: c.child ?? null,
    dob: c.dob ?? "",
    occupation: c.occupation ?? "",
    goals: c.goals,
    conditions: c.conditions,
    diagnoses: c.alsoListed,
    medications: c.medications ?? "",
    allergies: c.allergies ?? "",
    emName: c.emergency?.name ?? "",
    emRelation: c.emergency?.relation ?? "",
    emPhone: c.emergency?.phone ?? "",
    photo: c.photoRelease ? "yes" : "no",
    signedOn: c.intakeSignedOn ?? c.since,
  };
  return `/api/admin/sample-form-pdf?f=${toBase64Url(JSON.stringify(answers))}${view ? "&view=1" : ""}`;
}
