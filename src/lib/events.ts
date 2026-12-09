/** Events written into the site. New ones are added in the admin
 *  (Events > Add event) and saved in the database; see lib/eventsData.ts.
 *  Past ones drop off the home page on their own. */
export type EventPhoto = { src: string; alt: string };

/** What kind of event it is: the filters on the Events page. */
export type EventKind = "class" | "workshop" | "training";

export const EVENT_KINDS: { key: EventKind; label: string }[] = [
  { key: "class", label: "Group classes" },
  { key: "workshop", label: "Workshops" },
  { key: "training", label: "Training" },
];

export const kindLabel = (k: EventKind) =>
  ({ class: "Group class", workshop: "Workshop", training: "Training" })[k];

export type SiteEvent = {
  /** Used in the page address and as a key. */
  id: string;
  title: string;
  kind: EventKind;
  /** Start and end in Arizona time (no daylight saving: -07:00). */
  start: string;
  end: string;
  venue: string;
  address: string;
  /** Where the venue is, for the map on the event's page. */
  location?: { lat: number; lng: number };
  price: string;
  summary: string;
  /** Where people get tickets: the host's page, or our own later. Left
   *  out on sample events. */
  href?: string;
  photos: EventPhoto[];
  /** A placeholder: marked "Sample" on the Events page, shown only while
   *  there are no real upcoming events, and never on the home page. */
  sample?: boolean;
  /** The event's own page. */
  about?: string[];
  experience?: string[];
  /** Under the price, e.g. who sells the tickets. */
  ticketNote?: string;
  /** Tickets sold on this site through Square. */
  tickets?: { priceCents: number; spots: number };
};

/** An event with its date and time written out, for the pages. */
export type ListedEvent = SiteEvent & {
  date: string;
  longDate: string;
  time: string;
  length: string;
  kindName: string;
};

export const EVENTS: SiteEvent[] = [
  {
    id: "full-body-fascia-workshop-2026-12-06",
    title: "Full Body Fascia Workshop",
    kind: "workshop",
    start: "2026-12-06T10:30:00-07:00",
    end: "2026-12-06T11:30:00-07:00",
    venue: "Balencia Wellness Studio, Scottsdale",
    address: "8010 E McDowell Rd, Suite 209, Scottsdale, AZ 85257",
    price: "$35",
    summary:
      "Human Garage Fascia Maneuvers with guided group movement and intentional breathwork. Gentle twists, stretches and movements to ease tension and find more freedom in how you move.",
    href: "https://www.sweatpals.com/class/full-body-fascia-workshop",
    ticketNote: "Tickets are sold by the host on Sweatpals.",
    about: [
      "Join Dionna at Balencia Wellness Studio in Scottsdale for a full-body workshop of Human Garage Fascia Maneuvers: guided group movement paired with intentional breathwork.",
      "Expect gentle twists, stretches and movements that ease tension and help you find more freedom in how you move.",
    ],
    experience: [
      "Human Garage Fascia Maneuvers",
      "Guided group movement",
      "Intentional breathwork",
      "Gentle twists & stretches",
      "Easing tension",
      "More freedom in how you move",
    ],
    photos: [
      {
        src: "/images/events/balencia-dionna.jpg",
        alt: "Dionna at Balencia Wellness Studio",
      },
      {
        src: "/images/events/balencia-studio.jpg",
        alt: "The movement room at Balencia, mats and cushions laid out",
      },
      {
        src: "/images/events/balencia-lobby.jpg",
        alt: "Balencia's front desk",
      },
      {
        src: "/images/events/balencia-hall.jpg",
        alt: "The arched hallway at Balencia",
      },
      {
        src: "/images/events/balencia-lounge.jpg",
        alt: "Lounge chairs under an archway at sunset",
      },
    ],
  },
];

const TZ = "America/Phoenix";

export function eventDate(e: SiteEvent) {
  return new Date(e.start).toLocaleDateString("en-US", {
    timeZone: TZ,
    weekday: "short",
    month: "long",
    day: "numeric",
  });
}

export function eventTime(e: SiteEvent) {
  const t = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-US", {
      timeZone: TZ,
      hour: "numeric",
      minute: "2-digit",
    });
  return `${t(e.start)} – ${t(e.end)}`;
}

export const eventPath = (e: SiteEvent) => `/events/${e.id}`;

export function eventLongDate(e: SiteEvent) {
  return new Date(e.start).toLocaleDateString("en-US", {
    timeZone: TZ,
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/** "1 hour", "1.5 hours", "6 hours". */
export function eventLength(e: SiteEvent) {
  const h = (+new Date(e.end) - +new Date(e.start)) / 3_600_000;
  return `${Number(h.toFixed(1))} ${h === 1 ? "hour" : "hours"}`;
}

export function toListed(e: SiteEvent): ListedEvent {
  return {
    ...e,
    date: eventDate(e),
    longDate: eventLongDate(e),
    time: eventTime(e),
    length: eventLength(e),
    kindName: kindLabel(e.kind),
  };
}
