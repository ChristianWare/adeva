import {
  SERVICES,
  type ServiceItem,
} from "@/components/ServicesPage/ServicesList/services";

/** Extra details for each service's own page (/services/[slug]). Name,
 *  tagline, photo and buttons come from the Services page list, so the two
 *  stay in step. Words are from the services copy doc; no prices. */
type PageDetails = {
  slug: string;
  /** Short intro under the tagline. */
  lead: string;
  /** Second tag beside the group tag, e.g. where it happens. */
  tag: string;
  /** The small frosted card on the photo. */
  highlight: { label: string; value: string };
  /** The row of facts under the hero. */
  facts: { label: string; value: string }[];
};

const DETAILS: Record<string, PageDetails> = {
  biomagnetic: {
    slug: "biomagnetic-therapy",
    lead: "You rest comfortably on the table while therapeutic-grade magnets are placed on your body, to support your body's natural balance, down to the cellular level.",
    tag: "Studio",
    highlight: { label: "First session", value: "About 2 hours" },
    facts: [
      { label: "First session", value: "About 2 hours" },
      { label: "Follow-ups", value: "1 hour" },
      { label: "Where", value: "Studio" },
      { label: "You stay", value: "Fully clothed" },
      { label: "Bring", value: "Up to 10 items" },
    ],
  },
  fascia: {
    slug: "fascia-maneuvers",
    lead: "Slow, gentle movements that help your body let go of tension, pain and the stress and emotion it's been holding. Many people feel a difference in a single session.",
    tag: "Studio or Zoom",
    highlight: { label: "Also on", value: "Zoom" },
    facts: [
      { label: "One-on-one", value: "1 hour" },
      { label: "Where", value: "Studio or Zoom" },
      { label: "Pace", value: "Yours" },
      { label: "Group classes", value: "Monthly" },
    ],
  },
  "emotional-release": {
    slug: "emotional-trauma-release",
    lead: "A quiet, supported space to let go of what your body has been holding onto, with essential oils or Bach flower remedies, at a pace that feels safe for you.",
    tag: "Studio",
    highlight: { label: "Two ways to work", value: "Oils or Bach flowers" },
    facts: [
      { label: "Essential oils", value: "Up to 2 hours" },
      { label: "Bach flowers", value: "About 1.5 hours" },
      { label: "Where", value: "Studio" },
      { label: "Pace", value: "Yours" },
    ],
  },
  "babies-children": {
    slug: "babies-and-children",
    lead: "Gentle sessions for babies and children from 4 weeks old. Sessions go at your child's pace, and a parent or guardian stays in the room the whole time.",
    tag: "Studio",
    highlight: { label: "Sessions from", value: "4 weeks old" },
    facts: [
      { label: "Ages", value: "4 weeks and up" },
      { label: "Parent", value: "In the room" },
      { label: "Where", value: "Studio" },
      { label: "Consent form", value: "When booking" },
    ],
  },
  "mouth-jaw": {
    slug: "mouth-and-jaw-fascia-release",
    lead: "Gentle fascia work for the mouth and jaw, close to Dionna's heart after her own experience with trigeminal neuralgia.",
    tag: "Studio",
    highlight: { label: "Booked as part of", value: "Fascia Maneuvers" },
    facts: [
      { label: "Booked as", value: "A Fascia session" },
      { label: "Session", value: "1 hour" },
      { label: "Where", value: "Studio" },
      { label: "Pace", value: "Yours" },
    ],
  },
  herbal: {
    slug: "herbal-support",
    lead: "As a Certified Herbalist, Dionna can bring herbal knowledge into your sessions and share simple things you can do at home between visits.",
    tag: "In your sessions",
    highlight: { label: "From a", value: "Certified Herbalist" },
    facts: [
      { label: "Part of", value: "Your sessions" },
      { label: "Between visits", value: "Ideas for home" },
      { label: "Ask", value: "By text" },
    ],
  },
  classes: {
    slug: "classes-and-workshops",
    lead: "Monthly group fascia classes and workshops across the Valley, often with partner studios.",
    tag: "Around the Valley",
    highlight: { label: "Held", value: "Monthly" },
    facts: [
      { label: "How often", value: "Monthly" },
      { label: "Where", value: "Around the Valley" },
      { label: "Format", value: "Group" },
      { label: "Dates", value: "On Events" },
    ],
  },
  training: {
    slug: "practitioner-training",
    lead: "As a BMA approved instructor, Dionna teaches Biomagnetic Adjustment Therapy to new practitioners.",
    tag: "Training",
    highlight: { label: "Taught by a", value: "BMA approved instructor" },
    facts: [
      { label: "Teaching", value: "Biomagnetic" },
      { label: "Instructor", value: "BMA approved" },
      { label: "For", value: "New practitioners" },
    ],
  },
};

export type ServicePage = ServiceItem & PageDetails;

export const SERVICE_PAGES: ServicePage[] = SERVICES.map((s) => ({
  ...s,
  ...DETAILS[s.id],
}));

export const servicePage = (slug: string) =>
  SERVICE_PAGES.find((s) => s.slug === slug);

export const servicePath = (s: ServicePage) => `/services/${s.slug}`;
