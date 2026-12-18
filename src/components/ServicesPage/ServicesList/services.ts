import { BOOK_HREF } from "@/lib/booking";
import { TEXT_DIONNA } from "@/lib/siteInfo";

/** Every service on the Services page, in order: the four main sessions,
 *  then the ones also offered. Words are from the services copy doc. */
export type ServiceItem = {
  id: string;
  group: "main" | "also";
  /** Shown in the list on the left. */
  short: string;
  title: string;
  tagline: string;
  text: string;
  points: string[];
  image: string;
  alt: string;
  /** Vertical crop of the photo. */
  focus: string;
  card: { title: string; rows: string[]; note?: string };
  buttons: { text: string; href: string }[];
};

export const GROUPS = [
  { key: "main", label: "Main sessions" },
  { key: "also", label: "Also offered" },
] as const;

export const SERVICES: ServiceItem[] = [
  {
    id: "biomagnetic",
    group: "main",
    short: "Biomagnetic",
    title: "Biomagnetic Adjustment Therapy",
    tagline: "Gentle magnets, root-cause support",
    text: "You rest comfortably on the table while therapeutic-grade magnets are placed on your body. The practice uses their north polarity to support your body's natural balance, down to the cellular level. People come to Dionna looking for support with inflammation, pain, stress, and the balance of their hormones and emotions, and to find the root of what they're feeling. Many also come to stay well.",
    points: [
      "Talk through your goals and health history",
      "Rest on the table, fully clothed, while the magnets are placed",
      "Go over what's supporting your body and what's working against it",
    ],
    image: "/images/biomagnetic-session.jpg",
    alt: "Dionna placing magnets on a client resting on the session table",
    focus: "60%",
    card: {
      title: "Session details",
      rows: [
        "First session, about 2 hours",
        "Follow-ups, 1 hour",
        "In the studio",
      ],
      note: "Bring up to 10 things you use daily",
    },
    buttons: [
      { text: "Book your first session", href: BOOK_HREF },
      { text: "Book a follow-up", href: BOOK_HREF },
    ],
  },
  {
    id: "fascia",
    group: "main",
    short: "Fascia",
    title: "Fascia Maneuvers",
    tagline: "A few simple movements and six breaths",
    text: "Human Garage Fascia Maneuvers are slow, gentle movements that help your body let go of tension, pain and the stress and emotion it's been holding. Many people feel a difference in a single session. Dionna guides you through each movement and breath at your pace, adjusting to how your body feels that day.",
    points: [
      "Guided movement by movement, at your pace",
      "Mouth and jaw release is part of this work",
      "Group classes each month around the Valley",
    ],
    image: "/images/fascia-table.jpg",
    alt: "Dionna guiding a fascia maneuver with her hands on a client's ribs and hip as the client rests on the table",
    focus: "45%",
    card: {
      title: "Session details",
      rows: [
        "One-on-one, 1 hour",
        "In the studio or on Zoom",
        "Monthly group classes",
      ],
    },
    buttons: [
      { text: "Book a session", href: BOOK_HREF },
      { text: "See upcoming classes", href: "/events" },
    ],
  },
  {
    id: "emotional-release",
    group: "main",
    short: "Emotional Release",
    title: "Emotional Trauma Release",
    tagline: "With essential oils or Bach flowers",
    text: "A quiet, supported space to let go of what your body has been holding onto. Dionna works with essential oils or Bach flower remedies to help release stored stress, tension and emotion, at a pace that feels safe for you.",
    points: [
      "A quiet, supported space",
      "At a pace that feels safe for you",
      "Wellness support that can sit alongside counseling or therapy, not replace it",
    ],
    image: "/images/other2.jpg",
    alt: "Dionna holding a small bottle in front of the oil shelves",
    focus: "50%",
    card: {
      title: "Two ways to work",
      rows: [
        "Essential oils, up to 2 hours",
        "Bach flowers, about 1.5 hours",
        "In the studio",
      ],
    },
    buttons: [{ text: "Book a session", href: BOOK_HREF }],
  },
  {
    id: "babies-children",
    group: "main",
    short: "Babies & Children",
    title: "Babies & Children",
    tagline: "Gentle sessions for little ones",
    text: "Dionna sees babies and children from 4 weeks old. Sessions are gentle and go at your child's pace, and a parent or guardian stays in the room the whole time.",
    points: [
      "From 4 weeks old",
      "Gentle, and at your child's pace",
      "A parent or guardian in the room for anyone under 18",
    ],
    image: "/images/kids-magnets.jpg",
    alt: "Dionna placing small magnets on a smiling boy lying on the session table",
    focus: "50%",
    card: {
      title: "Good to know",
      rows: [
        "Ages 4 weeks - 12 years old",
        "Sessions, 1 hour",
        "A parent stays in the room",
        "In the studio",
      ],
      note: "Consent form signed when booking",
    },
    buttons: [{ text: "Book for your child", href: BOOK_HREF }],
  },
  {
    id: "mouth-jaw",
    group: "also",
    short: "Mouth & Jaw",
    title: "Mouth & Jaw Fascia Release",
    tagline: "Part of a Fascia Maneuvers session",
    text: "Gentle fascia work for the mouth and jaw, close to Dionna's heart after her own experience with trigeminal neuralgia.",
    points: [
      "Booked as part of a Fascia Maneuvers session",
      "Slow and gentle, at your pace",
    ],
    image: "/images/biomagnetic.jpg",
    alt: "A client resting while a practitioner cradles her jaw",
    focus: "45%",
    card: {
      title: "Good to know",
      rows: ["Part of a Fascia session", "In the studio"],
    },
    buttons: [{ text: "Book a session", href: BOOK_HREF }],
  },
  {
    id: "herbal",
    group: "also",
    short: "Herbal Support",
    title: "Herbal Support",
    tagline: "From a Certified Herbalist",
    text: "As a Certified Herbalist, Dionna can bring herbal knowledge into your sessions and share simple things you can do at home between visits.",
    points: [
      "Brought into your sessions",
      "Simple ideas for home, between visits",
    ],
    image: "/images/sage.jpg",
    alt: "Dionna with a small bottle by the herb shelves",
    focus: "50%",
    card: {
      title: "Good to know",
      rows: ["Part of your sessions", "Ideas for home"],
    },
    buttons: [{ text: "Ask Dionna", href: TEXT_DIONNA }],
  },
  {
    id: "classes",
    group: "also",
    short: "Classes",
    title: "Classes & Workshops",
    tagline: "Monthly, across the Valley",
    text: "Monthly group fascia classes and workshops across the Valley, often with partner studios.",
    points: [
      "Move and breathe with others",
      "Dates and places on the Events page",
    ],
    image: "/images/events/balencia-studio.jpg",
    alt: "A bright studio set up with mats for a group class",
    focus: "50%",
    card: {
      title: "Group classes",
      rows: ["Fascia classes", "Workshops", "Partner studios"],
    },
    buttons: [{ text: "See upcoming events", href: "/events" }],
  },
  {
    id: "training",
    group: "also",
    short: "Advanced Training",
    title: "Advanced Practitioner Training",
    tagline: "For certified, experienced practitioners",
    text: "Dionna offers continuing, advanced training in Biomagnetic Adjustment Therapy for practitioners who are already certified and experienced.",
    points: [
      "Biomagnetic Adjustment Therapy",
      "For certified, experienced practitioners",
    ],
    image: "/images/d3.jpg",
    alt: "Dionna reviewing a body chart on a stand",
    focus: "45%",
    card: {
      title: "Training",
      rows: ["Advanced and continuing", "For certified practitioners"],
    },
    buttons: [{ text: "Ask about the next training", href: TEXT_DIONNA }],
  },
];
