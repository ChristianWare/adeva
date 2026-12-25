import { EVENT_KINDS, type EventKind } from "@/lib/events";
import { MAX_PHOTOS, isEventPhoto, isUploadedPhoto } from "@/lib/eventPhotos";
import { EMPTY_DOC, cleanDoc, isEmptyDoc, type RichDoc } from "@/lib/richText";

/** The admin's event form, as it's sent to the server. Shared, so the
 *  form and the server check it the same way. */
export type EventInput = {
  title: string;
  kind: EventKind;
  /** YYYY-MM-DD, Arizona time. */
  day: string;
  /** HH:MM, 24-hour. */
  from: string;
  to: string;
  venue: string;
  /** Required: the event page shows it on a map. */
  address: string;
  /** Where the address is, from Google. Null if it couldn't be found. */
  lat: number | null;
  lng: number | null;
  /** Dollars as typed, e.g. "35". Empty: "Details coming soon". */
  price: string;
  summary: string;
  /** "About this event", from the editor: headings, lists, bold, links.
   *  Needed to publish. */
  about: RichDoc;
  /** One per line. */
  experience: string;
  /** link: a host sells the tickets · text: people text Dionna to join ·
   *  tickets: sold here through Square. */
  mode: "link" | "text" | "tickets";
  /** How many tickets there are, as typed. Selling tickets only. */
  spots: string;
  href: string;
  ticketNote: string;
  /** From EVENT_PHOTOS or uploaded, the first is the cover. */
  photos: string[];
  published: boolean;
};

export const BLANK_EVENT: EventInput = {
  title: "",
  kind: "class",
  day: "",
  from: "10:00",
  to: "11:00",
  venue: "",
  address: "",
  lat: null,
  lng: null,
  price: "",
  summary: "",
  about: EMPTY_DOC,
  experience: "",
  mode: "text",
  spots: "20",
  href: "",
  ticketNote: "",
  photos: [],
  published: false,
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const str = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/** "35", "$35" or "35.00" become "$35". Anything else is kept as typed,
 *  e.g. "Free" or "$25 to $40". */
export function priceLabel(price: string) {
  const p = price.trim();
  if (!p) return "";
  const n = p.replace(/^\$/, "");
  if (/^\d+(\.\d{1,2})?$/.test(n)) {
    const v = Number(n);
    return `$${Number.isInteger(v) ? v : v.toFixed(2)}`;
  }
  return p;
}

/** A ticket price in cents: "35", "$35.50" or "" / "Free" (0). Null when
 *  it isn't a price. */
export function priceCents(price: string): number | null {
  const p = price.trim().replace(/^\$/, "");
  if (!p || /^free$/i.test(p)) return 0;
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(p)) return null;
  return Math.round(Number(p) * 100);
}

export const lines = (text: string) =>
  text
    .split("\n")
    .map((x) => x.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);

/** A field of the event form. */
export type EventField = keyof EventInput;

/** Tidies and checks the form. When something needs fixing, error is the
 *  first thing to fix and fields lists every field that needs it, so the
 *  form can mark them all. */
export function checkEvent(
  body: unknown,
):
  | { ok: true; event: EventInput }
  | { ok: false; error: string; fields: EventField[] } {
  const b = (body ?? {}) as Record<string, unknown>;
  const kind = EVENT_KINDS.some((k) => k.key === b.kind)
    ? (b.kind as EventKind)
    : "class";
  const photos = Array.isArray(b.photos)
    ? [...new Set(b.photos.filter((p): p is string => typeof p === "string"))]
        .filter((p) => isEventPhoto(p) || isUploadedPhoto(p))
        .slice(0, MAX_PHOTOS)
    : [];
  const coord = (v: unknown, max: number) =>
    typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= max
      ? v
      : null;
  const lat = coord(b.lat, 90);
  const lng = coord(b.lng, 180);

  const event: EventInput = {
    title: str(b.title, 120),
    kind,
    day: str(b.day, 10),
    from: str(b.from, 5),
    to: str(b.to, 5),
    venue: str(b.venue, 160),
    address: str(b.address, 240),
    lat: lat !== null && lng !== null ? lat : null,
    lng: lat !== null && lng !== null ? lng : null,
    price: str(b.price, 40),
    summary: str(b.summary, 600),
    about: cleanDoc(b.about),
    experience: str(b.experience, 2000),
    mode: b.mode === "link" || b.mode === "tickets" ? b.mode : "text",
    spots: str(b.spots, 6),
    href: str(b.href, 500),
    ticketNote: str(b.ticketNote, 200),
    photos,
    published: b.published === true,
  };

  const problems: [EventField, string][] = [];
  const need = (field: EventField, error: string) => problems.push([field, error]);

  if (!event.title) need("title", "Add a title.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(event.day)) need("day", "Pick a date.");
  if (!TIME.test(event.from)) need("from", "Add a start time.");
  if (!TIME.test(event.to)) need("to", "Add an end time.");
  else if (TIME.test(event.from) && event.to <= event.from) {
    need("to", "The end time has to be after the start.");
  }
  if (!event.venue) need("venue", "Add the place.");
  if (!event.address) {
    need("address", "Add the address. The event page shows it on a map.");
  }
  if (event.published && !event.summary) {
    need("summary", "Add a short description before publishing.");
  }
  if (event.published && isEmptyDoc(event.about)) {
    need("about", "Write the About this event section before publishing.");
  }
  if (event.mode === "tickets") {
    const spots = Number(event.spots);
    if (!event.spots || !Number.isInteger(spots) || spots < 1 || spots > 500) {
      need("spots", "Add how many spots there are (1 to 500).");
    }
    if (priceCents(event.price) === null) {
      need(
        "price",
        "Add the ticket price as a number, e.g. 35, or leave it empty for a free event.",
      );
    }
  }
  if (event.mode === "link") {
    let url: URL | null = null;
    try {
      url = new URL(event.href);
    } catch {
      url = null;
    }
    if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) {
      need("href", "Add the host's ticket page, starting with https://");
    }
  }
  if (problems.length > 0) {
    return {
      ok: false,
      error:
        problems.length === 1
          ? problems[0][1]
          : `Fill in the ${problems.length} fields marked in red. First: ${problems[0][1]}`,
      fields: problems.map(([field]) => field),
    };
  }
  return { ok: true, event };
}
