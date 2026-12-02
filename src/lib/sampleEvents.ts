import type { SiteEvent } from "@/lib/events";

/** Sample events so the Events pages can be seen full, until Dionna adds
 *  real ones from her dashboard. Each is marked "Sample", has no ticket
 *  link, isn't indexed by Google and never shows on the home page. Delete
 *  this file (and its imports) once real events are in. */
const tba = "Location to be announced";

const SAMPLE_NOTE =
  "This is a sample event, showing how event pages will look. Real dates, places and tickets will be added by Dionna.";

const CLASS = {
  kind: "class" as const,
  venue: "Phoenix area",
  address: tba,
  price: "",
  summary:
    "Human Garage Fascia Maneuvers in a group: guided movement and breath, at your own pace.",
  about: [
    "A monthly group class of Human Garage Fascia Maneuvers: slow, gentle movement and breath, guided by Dionna.",
    SAMPLE_NOTE,
  ],
  experience: [
    "Human Garage Fascia Maneuvers",
    "Guided group movement",
    "Intentional breathwork",
    "Moving at your own pace",
  ],
  sample: true,
};

const WORKSHOP = {
  kind: "workshop" as const,
  venue: "Partner studio",
  address: tba,
  price: "",
  about: [
    "A longer group session of Human Garage Fascia Maneuvers and breath, held with a partner studio in the Valley.",
    SAMPLE_NOTE,
  ],
  experience: [
    "Human Garage Fascia Maneuvers",
    "Intentional breathwork",
    "Gentle twists & stretches",
    "Easing tension",
  ],
  sample: true,
};

const p = (src: string) => ({ src, alt: "" });

export const SAMPLE_EVENTS: SiteEvent[] = [
  {
    ...CLASS,
    id: "sample-group-class-jan",
    title: "Monthly Group Fascia Class",
    start: "2027-01-09T10:00:00-07:00",
    end: "2027-01-09T11:00:00-07:00",
    photos: [
      p("/images/breath.jpg"),
      p("/images/events/balencia-studio.jpg"),
      p("/images/d13.jpg"),
      p("/images/stones.jpg"),
      p("/images/sage.jpg"),
    ],
  },
  {
    ...WORKSHOP,
    id: "sample-breath-workshop-jan",
    title: "Fascia & Breathwork Workshop",
    start: "2027-01-23T10:00:00-07:00",
    end: "2027-01-23T11:30:00-07:00",
    summary:
      "A longer group session of Human Garage Fascia Maneuvers and intentional breathwork.",
    photos: [
      p("/images/d17.jpg"),
      p("/images/events/balencia-hall.jpg"),
      p("/images/breath.jpg"),
      p("/images/oils.jpg"),
      p("/images/d5.jpg"),
    ],
  },
  {
    ...CLASS,
    id: "sample-group-class-feb",
    title: "Monthly Group Fascia Class",
    start: "2027-02-06T10:00:00-07:00",
    end: "2027-02-06T11:00:00-07:00",
    photos: [
      p("/images/stones.jpg"),
      p("/images/events/balencia-studio.jpg"),
      p("/images/d1.jpg"),
      p("/images/breath.jpg"),
      p("/images/sage.jpg"),
    ],
  },
  {
    id: "sample-advanced-training-feb",
    title: "Advanced Practitioner Training",
    kind: "training",
    start: "2027-02-20T09:00:00-07:00",
    end: "2027-02-20T15:00:00-07:00",
    venue: "Central Phoenix",
    address: tba,
    price: "",
    summary:
      "Continuing, advanced Biomagnetic training for certified, experienced practitioners.",
    about: [
      "Continuing, advanced training in Biomagnetic Adjustment Therapy, for practitioners who are already certified and experienced.",
      SAMPLE_NOTE,
    ],
    experience: [
      "Biomagnetic Adjustment Therapy",
      "For certified practitioners",
      "Advanced, continuing study",
      "Taught by Dionna",
    ],
    photos: [
      p("/images/d3.jpg"),
      p("/images/d2.jpg"),
      p("/images/d14.jpg"),
      p("/images/d4.jpg"),
      p("/images/d11.jpg"),
    ],
    sample: true,
  },
  {
    ...CLASS,
    id: "sample-group-class-mar",
    title: "Monthly Group Fascia Class",
    start: "2027-03-06T10:00:00-07:00",
    end: "2027-03-06T11:00:00-07:00",
    photos: [
      p("/images/d13.jpg"),
      p("/images/events/balencia-studio.jpg"),
      p("/images/breath.jpg"),
      p("/images/d18.jpg"),
      p("/images/stones.jpg"),
    ],
  },
  {
    ...WORKSHOP,
    id: "sample-partner-workshop-mar",
    title: "Fascia Workshop with a Partner Studio",
    start: "2027-03-20T10:30:00-07:00",
    end: "2027-03-20T11:30:00-07:00",
    summary:
      "Gentle twists, stretches and breath with a partner studio in the Valley.",
    photos: [
      p("/images/sage.jpg"),
      p("/images/events/balencia-lounge.jpg"),
      p("/images/breath.jpg"),
      p("/images/events/balencia-lobby.jpg"),
      p("/images/d17.jpg"),
    ],
  },
];

export const ALL_EVENTS = (real: SiteEvent[]) =>
  [...real, ...SAMPLE_EVENTS].sort(
    (a, b) => +new Date(a.start) - +new Date(b.start),
  );
