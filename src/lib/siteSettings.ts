import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db, dbConfigured } from "@/lib/db";
import {
  DEFAULT_SITE,
  emailOk,
  formatPhone,
  smsFor,
  type SiteInfo,
} from "@/lib/siteInfo";

/** Dionna's business details and booking policy wording, as saved in the
 *  admin (a Setting), with the site's own wording for anything not saved.
 *  Pages read them through getSite(), cached and refreshed the moment she
 *  saves (SITE_TAG); emails and PDFs through site(), after primeSite(). */

export const SITE_TAG = "site-info";
const KEY = "site";

export type SiteEdit = Pick<
  SiteInfo,
  "phone" | "email" | "area" | "policy" | "fullPolicy"
>;

async function readSaved(): Promise<Partial<SiteEdit>> {
  if (!dbConfigured()) return {};
  try {
    const row = await db.setting.findUnique({ where: { key: KEY } });
    const v = row?.value;
    return v && typeof v === "object" && !Array.isArray(v)
      ? (v as Partial<SiteEdit>)
      : {};
  } catch (error) {
    console.error("[site settings]", error);
    return {};
  }
}

function merge(saved: Partial<SiteEdit>): SiteInfo {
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
  return { ok: true, edit };
}

/** Saves the parts given, keeping the rest. */
export async function saveSite(edit: Partial<SiteEdit>) {
  const saved = await readSaved();
  const next = { ...saved, ...edit };
  await db.setting.upsert({
    where: { key: KEY },
    create: { key: KEY, value: next },
    update: { value: next },
  });
  return merge(next);
}
