/** The three steps of a first visit, in the order they happen. */
export const STEPS = [
  {
    id: "first-visit-talk",
    short: "Talk it through",
    title: "Talk it through",
    text: "Settle in with a calming natural aroma while you and Dionna go over your health goals, your history and anything else you'd like to share.",
    points: [
      "Your goals and health history",
      "Natural aromatherapy",
      "Time for every question",
    ],
    image: "/images/d5.jpg",
    alt: "Dionna smiling in a leather chair in her studio",
    focus: "35%",
    card: {
      title: "How to prepare",
      rows: [
        "Stay well hydrated",
        "Light meal an hour before",
        "Cotton clothes and socks",
      ],
    },
  },
  {
    id: "first-visit-table",
    short: "Rest on the table",
    title: "Rest on the table",
    text: "Gentle therapeutic magnets are placed on your body until it's energetically balanced. You stay fully clothed and simply relax.",
    points: [
      "Gentle and non-invasive",
      "About 2 hours for a first session",
      "Compatibility testing of your items",
    ],
    image: "/images/oils-table.jpg",
    alt: "Amber essential oil bottles, rosemary and a mortar and pestle on a table",
    focus: "100%",
    // The bottles sit low in this photo, so the card goes up top.
    cardAt: "top",
    card: {
      title: "Bring with you",
      rows: ["Foods and drinks", "Supplements", "Body products"],
      note: "Up to 10 items you use daily",
    },
  },
  {
    id: "first-visit-results",
    short: "Your results",
    title: "See what your body showed",
    text: "Together you go over what's supporting your body and what's working against it, as it relates to your goals.",
    points: [
      "What supports your body",
      "What works against it",
      "Next steps, at your pace",
    ],
    image: "/images/d3.jpg",
    alt: "Dionna reviewing a body chart on a stand",
    focus: "45%",
    card: {
      title: "Your results",
      rows: ["Benefactors", "Aggressors", "Next steps"],
    },
  },
];
