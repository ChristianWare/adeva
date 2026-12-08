import type { EventPhoto } from "@/lib/events";

/** Photos an event added in the admin can use, from the site's own
 *  pictures. Uploading new photos comes later; until then Dionna picks
 *  from these. The first one picked is the cover. */
export const EVENT_PHOTOS: EventPhoto[] = [
  {
    src: "/images/events/balencia-studio.jpg",
    alt: "A movement room with mats and cushions laid out",
  },
  { src: "/images/d13.jpg", alt: "Dionna on the green sofa in her studio" },
  { src: "/images/d6.jpg", alt: "Dionna smiling, sitting in her studio" },
  { src: "/images/d5.jpg", alt: "Dionna in a leather chair in her studio" },
  { src: "/images/d17.jpg", alt: "Dionna seen in the round mirror in her studio" },
  { src: "/images/d10.jpg", alt: "Dionna at the door of her studio" },
  { src: "/images/breath.jpg", alt: "A woman breathing slowly, hands on her chest" },
  { src: "/images/stones.jpg", alt: "Smooth dark stones stacked on wood" },
  { src: "/images/sage.jpg", alt: "Fresh sage leaves in a stone bowl" },
  { src: "/images/oils.jpg", alt: "Oils with dried orange and lavender" },
  { src: "/images/oilsii.jpg", alt: "Dropper bottles of oils on a table" },
  {
    src: "/images/events/balencia-dionna.jpg",
    alt: "Dionna at Balencia Wellness Studio",
  },
  { src: "/images/events/balencia-hall.jpg", alt: "An arched hallway with plants" },
  {
    src: "/images/events/balencia-lounge.jpg",
    alt: "Lounge chairs under an archway",
  },
];

/** Used when an event has no photos picked. */
export const DEFAULT_EVENT_PHOTO = EVENT_PHOTOS[0];

export const isEventPhoto = (src: string) =>
  EVENT_PHOTOS.some((p) => p.src === src);
