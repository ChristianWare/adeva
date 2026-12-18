import "server-only";
import { createHmac } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { safeEqual } from "@/lib/admin/http";
import type { IntakeForm } from "@/lib/bookingRequest";
import { CONSENT_VERSION, FORM_VALID_DAYS, consentLines } from "@/lib/consent";

/** Dionna's Intake, Consent & Release form, on the server: whether a
 *  client's form is good to use, how a signature is saved, and the link
 *  that lets a client fill the form in from an email. */

/** How and where a form was signed, kept with it. */
export type SignedFrom = {
  /** The network address the form was sent from. */
  ip: string;
  /** "Safari on iPhone", from the browser's description of itself. */
  device: string;
  /** That description, as the browser gave it. */
  userAgent: string;
};

export type StoredIntake = IntakeForm & {
  signedAt?: string;
  /** The wording on screen when they signed, a line each ("## " starts a
   *  heading, "• " a bullet). */
  consent?: string[];
  /** CONSENT_VERSION when they signed. Missing on forms from before
   *  December 2026. */
  version?: string;
  /** Where they filled it in: the booking form, a form link, or on paper
   *  (marked by Dionna). */
  how?: "booking" | "link" | "paper";
  signedFrom?: SignedFrom;
};

export const asStoredIntake = (
  v: Prisma.JsonValue | null | undefined,
): StoredIntake | null =>
  v && typeof v === "object" && !Array.isArray(v)
    ? (v as unknown as StoredIntake)
    : null;

/** A short name for the browser and device, from its user agent. */
export function describeDevice(ua: string) {
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /Firefox\/|FxiOS/.test(ua)
        ? "Firefox"
        : /CriOS|Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : "A browser";
  const os = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android"
        : /Mac OS X|Macintosh/.test(ua)
          ? "Mac"
          : /Windows/.test(ua)
            ? "Windows"
            : /Linux/.test(ua)
              ? "Linux"
              : "";
  return os ? `${browser} on ${os}` : browser;
}

export function signedFrom(req: Request): SignedFrom {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    "";
  const userAgent = (req.headers.get("user-agent") ?? "").slice(0, 400);
  return { ip: ip.slice(0, 60), device: describeDevice(userAgent), userAgent };
}

/** A form as it's saved: the answers, when, the wording agreed to, and
 *  where it was signed. */
export function stampIntake(
  form: IntakeForm,
  how: "booking" | "link",
  from: SignedFrom | null,
  now = new Date(),
): StoredIntake {
  return {
    ...form,
    signedAt: now.toISOString(),
    consent: consentLines(),
    version: CONSENT_VERSION,
    how,
    ...(from && { signedFrom: from }),
  };
}

/** A form Dionna marked as signed on paper. Answers from an earlier
 *  online form are kept (the health checklist still shows in the admin);
 *  otherwise every answer is empty. */
export const paperIntake = (
  earlier: StoredIntake | null,
  now = new Date(),
): StoredIntake => ({
  dob: "",
  address: "",
  occupation: "",
  goals: [],
  conditions: [],
  otherCondition: "",
  diagnoses: [],
  otherDiagnosis: "",
  emName: "",
  emRelation: "",
  emPhone: "",
  waiver: true,
  photo: "",
  signature: "",
  ...earlier,
  signedAt: now.toISOString(),
  how: "paper",
});

export type FormState = "valid" | "none" | "expired" | "outdated";

/** Whether a client's form is good to use: signed in the last year, on
 *  today's wording (paper forms are Dionna's own copy, so only the year
 *  counts). */
export function formState(
  client: {
    intake: Prisma.JsonValue | null;
    intakeSignedAt: Date | null;
  },
  now = new Date(),
): { state: FormState; signedAt: Date | null; paper: boolean } {
  const intake = asStoredIntake(client.intake);
  const signedAt =
    client.intakeSignedAt ??
    (intake?.signedAt ? new Date(intake.signedAt) : null);
  if (!signedAt) return { state: "none", signedAt: null, paper: false };
  const paper = intake?.how === "paper" || !intake;
  const age = now.getTime() - signedAt.getTime();
  if (age > FORM_VALID_DAYS * 86_400_000) {
    return { state: "expired", signedAt, paper };
  }
  if (!paper && intake?.version !== CONSENT_VERSION) {
    return { state: "outdated", signedAt, paper };
  }
  return { state: "valid", signedAt, paper };
}

/* ---------- The link to fill it in ---------- */

function formKey(clientId: string) {
  const secret = process.env.SESSION_SECRET ?? "";
  return createHmac("sha256", secret)
    .update(`intake:${clientId}`)
    .digest("base64url")
    .slice(0, 24);
}

/** The page where a client fills in their form, for the booking it's
 *  for (shown at the top of the page). */
export const formPath = (clientId: string, bookingId?: string) =>
  `/intake/${encodeURIComponent(clientId)}?k=${formKey(clientId)}${bookingId ? `&b=${encodeURIComponent(bookingId)}` : ""}`;

export function formKeyOk(clientId: string, k: unknown) {
  if (!process.env.SESSION_SECRET || typeof k !== "string") return false;
  return safeEqual(k, formKey(clientId));
}

/** Why a client is being asked to fill the form in again. */
export function formAskReason(state: FormState) {
  return state === "expired"
    ? "Your form on file is more than a year old, so we ask for a fresh one."
    : state === "outdated"
      ? "Dionna's form has been updated, so we ask everyone to sign the new one."
      : "";
}
