import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db, dbConfigured } from "@/lib/db";
import { asHours, type StudioHours } from "@/lib/hours";
import {
  DEFAULT_SITE,
  emailOk,
  factsOf,
  formatPhone,
  linesOf,
  MAX_FACTS,
  smsFor,
  type SiteInfo,
} from "@/lib/siteInfo";

/** Dionna's business details, booking policy wording and studio hours,
 *  as saved in the admin (Settings), with the site's own for anything not
 *  saved.
 *  Pages read them through getSite(), cached and refreshed the moment she
 *  saves (SITE_TAG); emails and PDFs through site(), after primeSite(). */

export const SITE_TAG = "site-info";
const KEY = "site";
const HOURS_KEY = "hours";

export type SiteEdit = Pick<
  SiteInfo,
  | "phone"
  | "email"
  | "area"
  | "policy"
  | "fullPolicy"
  | "ticketPolicy"
  | "prepSteps"
  | "prepBring"
  | "prepSkip"
  | "beforeHeading"
  | "beforeFacts"
  | "beforeText"
>;

type Saved = Partial<SiteEdit> & { hours?: unknown };

async function readSaved(): Promise<Saved> {
  if (!dbConfigured()) return {};
  try {
    const rows = await db.setting.findMany({
      where: { key: { in: [KEY, HOURS_KEY] } },
    });
    const v = rows.find((r) => r.key === KEY)?.value;
    const details =
      v && typeof v === "object" && !Array.isArray(v)
        ? (v as Partial<SiteEdit>)
        : {};
    return { ...details, hours: rows.find((r) => r.key === HOURS_KEY)?.value };
  } catch (error) {
    console.error("[site settings]", error);
    return {};
  }
}

function merge(saved: Saved): SiteInfo {
  const pick = (k: keyof SiteEdit) =>
    typeof saved[k] === "string" && saved[k]!.trim()
      ? saved[k]!.trim()
      : DEFAULT_SITE[k];
  const phone = formatPhone(pick("phone")) || DEFAULT_SITE.phone;
  return {
    phone,
    sms: smsFor(phone),
    email: pick("email"),
    area: pick("area"),
    policy: pick("policy"),
    fullPolicy: pick("fullPolicy"),
    ticketPolicy: pick("ticketPolicy"),
    hours: asHours(saved.hours),
    prepSteps: pick("prepSteps"),
    // These two may be saved empty, to leave them out.
    prepBring: saved.prepBring?.trim() ?? DEFAULT_SITE.prepBring,
    prepSkip: saved.prepSkip?.trim() ?? DEFAULT_SITE.prepSkip,
    beforeHeading: pick("beforeHeading"),
    beforeFacts: pick("beforeFacts"),
    beforeText: pick("beforeText"),
  };
}

/** For pages: cached, and refreshed when Dionna saves. */
export async function getSite(): Promise<SiteInfo> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("days");
  return merge(await readSaved());
}

/** Read fresh, for the admin's Settings page and after saving. */
export async function freshSite(): Promise<SiteInfo> {
  return merge(await readSaved());
}

/* ---------- For emails and PDFs ---------- */

let current: SiteInfo = DEFAULT_SITE;

/** The details for an email or PDF being made. Call primeSite() first, in
 *  the request that makes it. */
export const site = () => current;

export async function primeSite() {
  current = await freshSite();
  return current;
}

/* ---------- Saving ---------- */

const LIMITS: Record<keyof SiteEdit, number> = {
  phone: 20,
  email: 120,
  area: 80,
  policy: 1500,
  fullPolicy: 800,
  ticketPolicy: 600,
  prepSteps: 1200,
  prepBring: 300,
  prepSkip: 800,
  beforeHeading: 260,
  beforeFacts: 700,
  beforeText: 500,
};

/** Checks what the admin sent: the cleaned details, or what's wrong. */
export function readSiteEdit(
  v: unknown,
): { ok: true; edit: Partial<SiteEdit> } | { ok: false; error: string } {
  if (!v || typeof v !== "object" || Array.isArray(v)) {
    return { ok: false, error: "Something went wrong. Please try again." };
  }
  const b = v as Record<string, unknown>;
  const edit: Partial<SiteEdit> = {};
  for (const k of Object.keys(LIMITS) as (keyof SiteEdit)[]) {
    if (typeof b[k] === "string") {
      edit[k] = (b[k] as string).trim().slice(0, LIMITS[k]);
    }
  }
  if (edit.phone !== undefined) {
    const phone = formatPhone(edit.phone);
    if (!phone) {
      return {
        ok: false,
        error: "The text line should be a 10-digit number, like 602-909-2776.",
      };
    }
    edit.phone = phone;
  }
  if (edit.email !== undefined && !emailOk(edit.email)) {
    return { ok: false, error: "Please check the email address." };
  }
  if (edit.area !== undefined && !edit.area) {
    return { ok: false, error: "Please say where the studio is." };
  }
  if (edit.policy !== undefined && edit.policy.length < 20) {
    return { ok: false, error: "The booking policy looks too short." };
  }
  if (edit.prepSteps !== undefined && !linesOf(edit.prepSteps).length) {
    return {
      ok: false,
      error: "Please add at least one thing to do before the session.",
    };
  }
  if (edit.beforeHeading !== undefined && edit.beforeHeading.length < 10) {
    return { ok: false, error: "Please write a heading for Before this." };
  }
  if (edit.beforeFacts !== undefined) {
    const lines = linesOf(edit.beforeFacts);
    const facts = factsOf(edit.beforeFacts);
    if (!facts.length) {
      return {
        ok: false,
        error:
          "Please add at least one fact, like “20+ years: As a cosmetologist”.",
      };
    }
    if (lines.length > MAX_FACTS) {
      return { ok: false, error: `Please keep it to ${MAX_FACTS} facts.` };
    }
    if (facts.length < lines.length) {
      return {
        ok: false,
        error:
          "Each fact needs a colon between its two parts, like “2020: The year I began”.",
      };
    }
    if (facts.some((f) => f.value.length > 14)) {
      return {
        ok: false,
        error:
          "The part before the colon shows very large, so keep it short (like “20+ years”).",
      };
    }
  }
  if (edit.beforeText !== undefined && edit.beforeText.length < 10) {
    return { ok: false, error: "Please write the paragraph for Before this." };
  }
  return { ok: true, edit };
}

/** Saves the parts given, keeping the rest. */
export async function saveSite(edit: Partial<SiteEdit>) {
  const { hours, ...details } = await readSaved();
  const next = { ...details, ...edit };
  await db.setting.upsert({
    where: { key: KEY },
    create: { key: KEY, value: next },
    update: { value: next },
  });
  return merge({ ...next, hours });
}

/** Saves the studio hours (already checked with readHours). */
export async function saveHours(hours: StudioHours) {
  await db.setting.upsert({
    where: { key: HOURS_KEY },
    create: { key: HOURS_KEY, value: hours },
    update: { value: hours },
  });
  return merge({ ...(await readSaved()), hours });
}
