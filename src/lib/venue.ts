import "server-only";
import { db, dbConfigured } from "@/lib/db";

/** Where sessions happen, set by Dionna in Settings > Studio & Zoom: the
 *  studio's full address and directions, and her Zoom details. They only
 *  ever go to clients in their emails (the confirmation, a new time, and
 *  the reminders), never on the site's pages. Anything left blank falls
 *  back to the STUDIO_ADDRESS, STUDIO_DIRECTIONS and ZOOM_LINK settings
 *  on Vercel. */

export type Venue = {
  address: string;
  directions: string;
  zoomLink: string;
  zoomId: string;
  zoomPasscode: string;
  zoomNote: string;
};

const KEY = "venue";

const LIMITS: Record<keyof Venue, number> = {
  address: 300,
  directions: 600,
  zoomLink: 500,
  zoomId: 40,
  zoomPasscode: 40,
  zoomNote: 600,
};

/** What Dionna saved, as entered (blank where she left it blank). */
export async function savedVenue(): Promise<Venue> {
  const empty: Venue = {
    address: "",
    directions: "",
    zoomLink: "",
    zoomId: "",
    zoomPasscode: "",
    zoomNote: "",
  };
  if (!dbConfigured()) return empty;
  const row = await db.setting.findUnique({ where: { key: KEY } });
  return readVenue(row?.value) ?? empty;
}

/** What emails use: her saved details, with Vercel's settings for blanks. */
export async function getVenue(): Promise<Venue> {
  const saved = await savedVenue().catch(() => null);
  const env = (name: string) => process.env[name]?.trim() ?? "";
  return {
    address: saved?.address || env("STUDIO_ADDRESS"),
    directions: saved?.directions || env("STUDIO_DIRECTIONS"),
    zoomLink: saved?.zoomLink || env("ZOOM_LINK"),
    zoomId: saved?.zoomId ?? "",
    zoomPasscode: saved?.zoomPasscode ?? "",
    zoomNote: saved?.zoomNote ?? "",
  };
}

/** Tidies what the admin sent, or null when it isn't a venue at all. */
export function readVenue(v: unknown): Venue | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const b = v as Record<string, unknown>;
  const pick = (k: keyof Venue) =>
    typeof b[k] === "string" ? (b[k] as string).trim().slice(0, LIMITS[k]) : "";
  return {
    address: pick("address"),
    directions: pick("directions"),
    zoomLink: pick("zoomLink"),
    zoomId: pick("zoomId"),
    zoomPasscode: pick("zoomPasscode"),
    zoomNote: pick("zoomNote"),
  };
}

/** A Zoom link must be a web address (so the button in the email works). */
export const zoomLinkOk = (link: string) =>
  !link || /^https:\/\/[^\s]+$/i.test(link);

export async function saveVenue(v: Venue) {
  await db.setting.upsert({
    where: { key: KEY },
    create: { key: KEY, value: v },
    update: { value: v },
  });
  return v;
}
