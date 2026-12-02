import type { SiteEvent } from "@/lib/events";

/** Sample events so the Events page can be seen full, until Dionna adds
 *  real ones from her dashboard. Each is marked "Sample" on the page, has
 *  no ticket link and never shows on the home page. Delete this file (and
 *  its import on the Events page) once real events are in. */
const tba = "Location to be announced";

export const SAMPLE_EVENTS: SiteEvent[] = [
  {
    id: "sample-group-class-jan",
    title: "Monthly Group Fascia Class",
    kind: "class",
    start: "2027-01-09T10:00:00-07:00",
    end: "2027-01-09T11:00:00-07:00",
    venue: "Phoenix area",
    address: tba,
    price: "",
    summary:
      "Human Garage Fascia Maneuvers in a group: guided movement and breath, at your own pace.",
    photos: [{ src: "/images/breath.jpg", alt: "" }],
    sample: true,
  },
  {
    id: "sample-breath-workshop-jan",
    title: "Fascia & Breathwork Workshop",
    kind: "workshop",
    start: "2027-01-23T10:00:00-07:00",
    end: "2027-01-23T11:30:00-07:00",
    venue: "Partner studio",
    address: tba,
    price: "",
    summary:
      "A longer group session of Human Garage Fascia Maneuvers and intentional breathwork.",
    photos: [{ src: "/images/d17.jpg", alt: "" }],
    sample: true,
  },
  {
    id: "sample-group-class-feb",
    title: "Monthly Group Fascia Class",
    kind: "class",
    start: "2027-02-06T10:00:00-07:00",
    end: "2027-02-06T11:00:00-07:00",
    venue: "Phoenix area",
    address: tba,
    price: "",
    summary:
      "Human Garage Fascia Maneuvers in a group: guided movement and breath, at your own pace.",
    photos: [{ src: "/images/stones.jpg", alt: "" }],
    sample: true,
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
    photos: [{ src: "/images/d3.jpg", alt: "" }],
    sample: true,
  },
  {
    id: "sample-group-class-mar",
    title: "Monthly Group Fascia Class",
    kind: "class",
    start: "2027-03-06T10:00:00-07:00",
    end: "2027-03-06T11:00:00-07:00",
    venue: "Phoenix area",
    address: tba,
    price: "",
    summary:
      "Human Garage Fascia Maneuvers in a group: guided movement and breath, at your own pace.",
    photos: [{ src: "/images/d13.jpg", alt: "" }],
    sample: true,
  },
  {
    id: "sample-partner-workshop-mar",
    title: "Fascia Workshop with a Partner Studio",
    kind: "workshop",
    start: "2027-03-20T10:30:00-07:00",
    end: "2027-03-20T11:30:00-07:00",
    venue: "Partner studio",
    address: tba,
    price: "",
    summary:
      "Gentle twists, stretches and breath with a partner studio in the Valley.",
    photos: [{ src: "/images/sage.jpg", alt: "" }],
    sample: true,
  },
];
