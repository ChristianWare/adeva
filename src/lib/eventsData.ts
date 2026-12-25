import "server-only";
import { Prisma, type Event as EventRow } from "@prisma/client";
import { cacheLife, cacheTag } from "next/cache";
import { db, dbConfigured } from "@/lib/db";
import {
  lines,
  priceCents,
  priceLabel,
  type EventInput,
} from "@/lib/eventInput";
import { centsLabel } from "@/lib/tickets";
import {
  DEFAULT_EVENT_PHOTO,
  EVENT_PHOTOS,
  isUploadedPhoto,
} from "@/lib/eventPhotos";
import { EVENTS, type EventKind, type EventPhoto, type SiteEvent } from "@/lib/events";
import { cleanDoc, docParagraphs, isEmptyDoc } from "@/lib/richText";

/** Events for the public pages: the ones added in the admin and
 *  published, plus any still written into lib/events.ts. Cached and
 *  tagged "events", so publishing or changing one updates the pages. */

export const EVENTS_TAG = "events";

/** "2027-01-10T10:00:00-07:00": how the pages expect a time. */
function azIso(d: Date) {
  return `${new Date(d.getTime() - 7 * 3_600_000).toISOString().slice(0, 16)}:00-07:00`;
}

const photosOf = (v: Prisma.JsonValue): EventPhoto[] => {
  const list = Array.isArray(v) ? v : [];
  const out = list
    .map((p) => {
      if (!p || typeof p !== "object" || Array.isArray(p)) return undefined;
      const { src, alt } = p as { src?: string; alt?: string };
      if (!src) return undefined;
      if (isUploadedPhoto(src)) return { src, alt: alt ?? "" };
      return EVENT_PHOTOS.find((x) => x.src === src);
    })
    .filter((p): p is EventPhoto => Boolean(p));
  return out.length ? out : [DEFAULT_EVENT_PHOTO];
};

export function rowToSite(row: EventRow): SiteEvent {
  // Cleaned again on the way out, so the page only ever draws what the
  // editor can make.
  const doc = row.aboutDoc ? cleanDoc(row.aboutDoc) : null;
  return {
    id: row.id,
    title: row.title,
    kind: row.kind as EventKind,
    start: azIso(row.start),
    end: azIso(row.end),
    venue: row.venue,
    address: row.address,
    ...(row.lat !== null && row.lng !== null
      ? { location: { lat: row.lat, lng: row.lng } }
      : {}),
    price: row.price,
    summary: row.summary,
    href: row.href ?? undefined,
    ticketNote: row.ticketNote ?? undefined,
    photos: photosOf(row.photos),
    tickets:
      row.sellTickets && row.spots
        ? { priceCents: row.priceCents ?? 0, spots: row.spots }
        : undefined,
    about: row.about.length ? row.about : undefined,
    aboutDoc: doc && !isEmptyDoc(doc) ? doc : undefined,
    experience: row.experience.length ? row.experience : undefined,
  };
}

/** The form's fields as a database row. */
export function inputToRow(e: EventInput) {
  const selling = e.mode === "tickets";
  const cents = selling ? (priceCents(e.price) ?? 0) : null;
  return {
    title: e.title,
    kind: e.kind,
    start: new Date(`${e.day}T${e.from}:00-07:00`),
    end: new Date(`${e.day}T${e.to}:00-07:00`),
    venue: e.venue,
    address: e.address,
    lat: e.lat,
    lng: e.lng,
    price: cents !== null ? centsLabel(cents) : priceLabel(e.price),
    summary: e.summary,
    about: docParagraphs(e.about),
    aboutDoc: isEmptyDoc(e.about)
      ? Prisma.DbNull
      : (e.about as unknown as Prisma.InputJsonValue),
    experience: lines(e.experience),
    href: e.mode === "link" ? e.href : null,
    sellTickets: selling,
    priceCents: cents,
    spots: selling ? Number(e.spots) : null,
    ticketNote: e.ticketNote || null,
    photos: e.photos
      .map(
        (src) =>
          EVENT_PHOTOS.find((p) => p.src === src) ??
          (isUploadedPhoto(src, process.env.CLOUDINARY_CLOUD_NAME)
            ? { src, alt: `Photo from ${e.title}` }
            : null),
      )
      .filter((p): p is EventPhoto => Boolean(p)),
    published: e.published,
  };
}

/** A page address from the title and date, e.g. self-amor-2027-01-10,
 *  with a number on the end if it's taken. */
export async function newEventId(title: string, day: string) {
  const base =
    `${title}`
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "event";
  const stem = `${base}-${day}`;
  const taken = new Set(
    [
      ...EVENTS.map((e) => e.id),
      ...(
        await db.event.findMany({
          where: { id: { startsWith: stem } },
          select: { id: true },
        })
      ).map((e) => e.id),
    ],
  );
  if (!taken.has(stem)) return stem;
  for (let n = 2; ; n++) if (!taken.has(`${stem}-${n}`)) return `${stem}-${n}`;
}

const byStart = (a: SiteEvent, b: SiteEvent) =>
  +new Date(a.start) - +new Date(b.start);

/** Reads the published events from the database. Not cached itself:
 *  the cached functions below call it. */
async function readEvents(where: Prisma.EventWhereInput = {}) {
  if (!dbConfigured()) return [];
  try {
    const rows = await db.event.findMany({
      where: { published: true, deletedAt: null, ...where },
      orderBy: { start: "asc" },
    });
    return rows.map(rowToSite);
  } catch (error) {
    console.error("[events] couldn't read events", error);
    return [];
  }
}

/** Every real event, soonest first: published ones from the admin and
 *  the ones in lib/events.ts. If the database can't be reached, the
 *  site still shows the ones in code. */
export async function siteEvents(): Promise<SiteEvent[]> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("hours");
  return [...EVENTS, ...(await readEvents())].sort(byStart);
}

/** What the Events page lists: upcoming events, soonest first. */
export async function listedEvents(now = new Date()) {
  return (await siteEvents()).filter((e) => new Date(e.end) > now);
}

/** Events that have ended, the latest first: "Past events" on the Events
 *  page. */
export async function pastEvents(now = new Date()) {
  return (await siteEvents())
    .filter((e) => new Date(e.end) <= now)
    .reverse();
}

/** One event by its page address. Cached per
 *  address, and read fresh from the database the first time, so an
 *  event's page works the moment it's published. */
export async function findEvent(id: string): Promise<SiteEvent | null> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("hours");
  return (
    EVENTS.find((e) => e.id === id) ??
    (await readEvents({ id }))[0] ??
    null
  );
}

/** Up to three other upcoming events for an event's page, read fresh in
 *  the same way. */
export async function otherEvents(id: string): Promise<SiteEvent[]> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("hours");
  const now = new Date();
  return [...EVENTS, ...(await readEvents())]
    .filter((e) => new Date(e.end) > now && e.id !== id)
    .sort(byStart)
    .slice(0, 3);
}
