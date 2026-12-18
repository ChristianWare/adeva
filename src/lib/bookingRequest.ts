import {
  STOP_CONDITIONS,
  ZOOM_PAID_IN_FULL,
  sessionById,
  type Session,
  type SessionId,
} from "@/lib/bookingConfig";

/** What the booking page sends when someone pays, shared by the page and
 *  the server so the two can't drift apart. The server checks every field
 *  again and works out the price itself. */

/** How the emergency contact is related to the client: the choices in
 *  the booking form's Relation menu. */
export const RELATIONS = [
  "Spouse or partner",
  "Parent",
  "Child",
  "Sibling",
  "Other relative",
  "Friend",
  "Caregiver",
  "Other",
] as const;

export type Relation = (typeof RELATIONS)[number];

export const isRelation = (v: unknown): v is Relation =>
  typeof v === "string" && (RELATIONS as readonly string[]).includes(v);

export type IntakeForm = {
  dob: string;
  address: string;
  occupation: string;
  goals: string[];
  conditions: string[];
  otherCondition: string;
  diagnoses: string[];
  otherDiagnosis: string;
  /** Optional, asked from December 2026. */
  medications?: string;
  allergies?: string;
  emName: string;
  /** One of RELATIONS. Empty on forms signed before it was asked. */
  emRelation: string;
  emPhone: string;
  waiver: boolean;
  photo: "yes" | "no" | "";
  signature: string;
};

/** What's wrong with an intake form, or "" when it's complete. `signer`
 *  is the full name the signature must match. */
export function intakeProblem(f: IntakeForm | null, signer: string) {
  if (
    !f ||
    !f.dob ||
    !f.goals[0]?.trim() ||
    !f.emName.trim() ||
    !isRelation(f.emRelation) ||
    digits(f.emPhone).length < 10 ||
    !f.waiver ||
    !f.photo
  ) {
    return "Please finish the intake and consent form.";
  }
  if (!sameName(f.signature, signer)) {
    return "Please sign with the same full name you entered above.";
  }
  return "";
}

export type BookingRequest = {
  /** Square's one-time card token. */
  token: string;
  /** Pay the whole price now instead of the deposit. */
  payInFull: boolean;
  sessionId: SessionId;
  location: "studio" | "zoom";
  who: "me" | "child" | null;
  firstVisit: boolean | null;
  hadFirst: boolean;
  day: string;
  time: number;
  contact: { name: string; email: string; phone: string };
  child: { name: string; dob: string; stayInRoom: boolean } | null;
  /** First visits only. */
  intake: IntakeForm | null;
  notes: string;
  agree: boolean;
  /** A discount code, as typed (checked again on the server). */
  code: string;
};

/** Zoom sessions are paid in full; everything else takes a deposit. */
/** What's charged when booking online: the deposit, or the full price
 *  for a Zoom session or when the client chose to pay in full. */
export function dueToday(
  session: Session,
  location: "studio" | "zoom",
  payInFull = false,
) {
  const zoom = Boolean(session.zoom && location === "zoom");
  return (zoom && ZOOM_PAID_IN_FULL) || payInFull
    ? session.price
    : session.deposit;
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const digits = (v: string) => v.replace(/\D/g, "");
/** True when two names match, ignoring capitals and extra spaces: the
 *  typed signature has to be the same full name given above it. */
export const sameName = (a: string, b: string) => {
  const norm = (v: string) => v.trim().replace(/\s+/g, " ").toLowerCase();
  return norm(a).length > 1 && norm(a) === norm(b);
};

/** Checks a request the way the booking page does. Returns the session
 *  and who it's for, or a message to show. */
export function checkRequest(
  r: BookingRequest,
):
  | { ok: true; session: Session; forChild: boolean; isFirst: boolean }
  | { ok: false; error: string } {
  const session = sessionById(r.sessionId);
  if (!session) return { ok: false, error: "Please choose a session." };
  if (r.location === "zoom" && !session.zoom) {
    return { ok: false, error: "That session is in the studio only." };
  }

  const forChild = session.childOnly ? true : r.who === "child";
  if (!session.childOnly && r.who !== "me" && r.who !== "child") {
    return { ok: false, error: "Please say who the session is for." };
  }
  if (session.returningOnly ? !r.hadFirst : r.firstVisit === null) {
    return { ok: false, error: "Please answer the questions in step 1." };
  }
  const isFirst = session.returningOnly ? false : Boolean(r.firstVisit);

  const c = r.contact;
  if (
    c.name.trim().length < 2 ||
    !isEmail(c.email.trim()) ||
    digits(c.phone).length < 10
  ) {
    return { ok: false, error: "Please check your name, email and phone." };
  }
  if (
    forChild &&
    !(r.child && r.child.name.trim() && r.child.dob && r.child.stayInRoom)
  ) {
    return { ok: false, error: "Please fill in your child's details." };
  }

  if (isFirst) {
    const f = r.intake;
    const problem = intakeProblem(f, c.name);
    if (problem || !f) return { ok: false, error: problem };
    if (
      session.biomagnetic &&
      f.conditions.some((x) => STOP_CONDITIONS.includes(x))
    ) {
      return {
        ok: false,
        error:
          "Biomagnetic sessions aren't suitable with an implanted device, during pregnancy, or after recent chemotherapy or a heart bypass. Please text Dionna first.",
      };
    }
  }

  if (!r.agree) {
    return { ok: false, error: "Please agree to the deposit policy." };
  }
  return { ok: true, session, forChild, isFirst };
}
