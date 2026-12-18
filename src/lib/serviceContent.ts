import { BOOK_HREF } from "@/lib/booking";
import { TEXT_DIONNA } from "@/lib/siteInfo";
import type { ServiceId } from "@/lib/serviceLinks";
import { MOM_TESTIMONIAL, type Testimonial } from "@/lib/testimonials";

/** The sections under the hero on each service page. Everything here comes
 *  from the services copy doc, Dionna's answers and the rest of the site:
 *  no prices, no promises, and nothing made up. A section a service has
 *  nothing real to say in is left out, and its page simply skips it. */

type Link = { text: string; href: string };

/** One part of a longer write-up in Dionna's own words. */
export type AboutSection = {
  heading: string;
  /** A short line under the heading. */
  lead?: string;
  paragraphs?: string[];
  /** The line that introduces the list. */
  listIntro?: string;
  list?: string[];
  /** Paragraphs after the list. */
  after?: string[];
  /** Lines set in bold. */
  strong?: string[];
};

export type ServiceContent = {
  overview: string;
  /** A longer write-up from Dionna, under the overview. The closing part
   *  ends with a button and her disclaimer. */
  about?: {
    /** In "On this page" and above the section. */
    label: string;
    sections: AboutSection[];
    closing: AboutSection & { cta: Link; disclaimer: string };
  };
  /** "Good for" cards. */
  goodFor?: { title: string; text: string }[];
  /** The two boxes under the cards. The second is "Not suitable if you…"
   *  where there's a real reason someone shouldn't book. */
  fit?: {
    good: string[];
    other: { title: string; items: string[]; muted?: boolean };
  };
  /** The dark timeline. */
  steps?: {
    heading: [string, string];
    items: { label: string; title: string; text: string }[];
  };
  /** Session cards, laid out like a pricing table but with no prices:
   *  prices show at checkout. */
  options?: {
    name: string;
    sub: string;
    prefix?: string;
    value: string;
    checks: string[];
    featured?: boolean;
    cta?: Link;
  }[];
  /** "Before you come": Dionna's own list, for Biomagnetic and Fascia. */
  prep?: { note: string; image: string; alt: string };
  /** A client's words, with a photo beside them. */
  testimonial?: { quote: Testimonial; image: string; alt: string };
  related: ServiceId[];
  faqs: { q: string; a: string }[];
  /** The main call to action on the page. */
  cta: Link;
};

const BOOK: Link = { text: "Book now", href: BOOK_HREF };

/** Dionna's preparation list, for Biomagnetic and Fascia sessions. */
export const PREP = {
  do: [
    "Stay well hydrated",
    "Eat a light meal an hour before",
    "Wear comfortable cotton clothing",
    "Wear or bring socks",
    "Wear a wireless bra",
  ],
  avoid: [
    "Perfumes, colognes and fragrances",
    "Wet hair (arrive with it dry)",
    "Underwire bras",
  ],
};

const FAQ = {
  hsa: {
    q: "Do you take HSA or FSA cards?",
    a: "Yes. You pay a small deposit when you book, and the rest at your visit by card, cash, Zelle or HSA/FSA card.",
  },
  reschedule: {
    q: "What if I need to reschedule?",
    a: "You can reschedule up to 24 hours ahead and keep your deposit. Within 24 hours, deposits and payments aren't refunded.",
  },
  doctor: {
    q: "Does this replace my doctor?",
    a: "No. These are wellness practices that work alongside your medical care, not in place of it. Keep working with your doctor, and don't change any medication or treatment without talking to them first.",
  },
  howMany: {
    q: "How many sessions will I need?",
    a: "It depends on what you're working on and how your body responds. Dionna talks it through with you at your first visit.",
  },
  online: {
    q: "Can I do a session online?",
    a: "Yes, Fascia Maneuver one-on-one sessions are available on Zoom. Biomagnetic and Emotional Trauma Release sessions happen in the studio.",
  },
};

export const SERVICE_CONTENT: Record<ServiceId, ServiceContent> = {
  biomagnetic: {
    overview:
      "Biomagnetic Adjustment Therapy uses the north polarity of therapeutic-grade magnets to support your body's natural balance, down to the cellular level. You rest on the table, fully clothed, while Dionna places the magnets.",
    // Dionna's own write-up, as she sent it (headings in the site's
    // sentence case, and the service's full name throughout, as she asked).
    about: {
      label: "About Biomagnetic",
      sections: [
        {
          heading: "Reignite your body's natural electricity",
          lead: "Reconnect. Recharge. Restore balance.",
          paragraphs: [
            "Your body is naturally electric. Every cell relies on electrical and chemical signals to communicate, regenerate, and perform its vital functions.",
            "In today's fast-paced world, chronic stress, environmental stressors, and disconnection from nature can leave you feeling depleted, overwhelmed, and out of balance.",
            "Through Biomagnetic Adjustment Therapy and holistic energy-balancing techniques, our sessions are designed to support your body's natural processes and promote overall well-being.",
          ],
          listIntro: "Your sessions focus on:",
          list: [
            "Exploring potential sources of physical and energetic imbalance.",
            "Utilizing therapeutic magnets and negative ion energy as complementary wellness practices.",
            "Supporting relaxation, restoration, and natural vitality.",
            "Promoting energetic balance and a sense of grounding.",
            "Encouraging healthy energetic hygiene and reducing feelings of overwhelm.",
            "Reconnecting your body with its natural rhythms.",
          ],
          after: [
            "Give your body the opportunity to rest, recharge, and reconnect.",
          ],
        },
        {
          heading: "True wellness begins from within",
          lead: "Reignite your energy. Restore balance. Rediscover vitality.",
          paragraphs: [
            "Your body is an extraordinary network of electrical, chemical, and biological activity. Every cell depends on energy to communicate, function, regenerate, and maintain balance.",
            "At the foundation of cellular energy production is a natural biological process known as electron transfer, which helps with the process of producing ATP—the energy currency that fuels your body's vital functions.",
            "Chronic stress, emotional tension, environmental stressors, and the demands of everyday life can leave your body feeling depleted and out of balance.",
            "Biomagnetic Adjustment Therapy is a holistic wellness modality that focuses on supporting your body's energetic balance through the intentional application of magnetic fields, creating an environment that encourages relaxation, restoration, and overall well-being.",
          ],
        },
        {
          heading: "Restore your body's energetic balance",
          paragraphs: [
            "Our approach recognizes the important relationship between electricity, magnetism, and the body's natural biological processes.",
          ],
          listIntro:
            "Through the strategic placement of magnets, Biomagnetic Adjustment Therapy sessions are designed to:",
          list: [
            "Address areas of perceived energetic imbalance.",
            "Encourage relaxation and the release of accumulated tension.",
            "Support your body's natural restorative processes.",
            "Promote energetic balance and grounding.",
            "Encourage renewed vitality and overall well-being.",
            "Complement your existing health and wellness routine.",
          ],
        },
        {
          heading: "Your body is unique—your wellness journey should be, too",
          paragraphs: [
            "No two bodies are alike. Your experiences, environment, emotions, and lifestyle all contribute to your individual wellness needs.",
            "Rather than taking a one-size-fits-all approach, each Biomagnetic Adjustment Therapy session is personalized to honor your body's unique needs.",
            "Nutrition, supplements, exercise, and rest are all important foundations of health. Our modality takes a complementary approach by also focusing on your energetic well-being.",
          ],
        },
        {
          heading: "The power of biomagnetics",
          paragraphs: [
            "The human body naturally generates electrical activity, and the relationship between electricity and magnetism is an established principle of physics.",
            "The use of magnets in traditional wellness practices dates back centuries. Our approach incorporates the intentional application of the north polarity side of therapeutic magnets as part of our specialized Biomagnetic Adjustment Therapy technique.",
            "Each session is performed in person, allowing for a personalized, hands-on approach to your energetic wellness. We do not offer remote biomagnetic adjustments.",
          ],
        },
      ],
      closing: {
        heading: "Reconnect with your body's natural vitality",
        paragraphs: [
          "Give your body the opportunity to rest, recharge, and restore a sense of balance from within.",
        ],
        strong: [
          "Your body is remarkable. Honor its uniqueness, nurture its energy, and make your well-being a priority.",
          "Rediscover your energy. Restore your balance. Reclaim your vitality.",
          "Schedule your Biomagnetic Adjustment Therapy session today.",
        ],
        cta: BOOK,
        disclaimer:
          "Biomagnetic Adjustment Therapy is a complementary wellness modality and is not intended to diagnose, treat, cure, or prevent disease or replace professional medical care. Results are based on each individual.",
      },
    },
    goodFor: [
      {
        title: "Inflammation",
        text: "Gentle support, alongside your medical care",
      },
      { title: "Pain", text: "A calm, non-invasive session on the table" },
      { title: "Stress", text: "Time to rest while the magnets are placed" },
      { title: "Hormones & emotions", text: "Support for the balance of both" },
      {
        title: "Finding the root",
        text: "Looking for the root of what you're feeling",
      },
      { title: "Staying well", text: "Many clients come to stay well" },
    ],
    fit: {
      good: [
        "Want a gentle, non-invasive session",
        "Are looking for the root of what you're feeling",
        "Can rest on the table, fully clothed, for about 2 hours on your first visit",
      ],
      other: {
        title: "Not suitable if you…",
        muted: true,
        items: [
          "Have an implanted electronic medical device, such as a pacemaker, ICD, insulin pump or nerve stimulator",
          "Are pregnant",
        ],
      },
    },
    steps: {
      heading: ["What your first visit", "looks like."],
      items: [
        {
          label: "Before",
          title: "Book and fill out your forms",
          text: "Pay a small deposit and fill out a short intake and consent form.",
        },
        {
          label: "Arrive",
          title: "Settle in",
          text: "A calming natural aroma while you talk through your goals and health history.",
        },
        {
          label: "Session",
          title: "Rest, fully clothed",
          text: "The magnets are placed while you relax. Gentle and non-invasive.",
        },
        {
          label: "Results",
          title: "See what your body showed",
          text: "Go over what's supporting your body and what's working against it.",
        },
        {
          label: "After",
          title: "Next steps, at your pace",
          text: "Follow-ups are 1 hour, for clients who've had a first session.",
        },
      ],
    },
    options: [
      {
        name: "First session",
        sub: "Your first visit",
        prefix: "About",
        value: "2 hours",
        featured: true,
        checks: [
          "Your goals and health history",
          "Compatibility testing of up to 10 items",
          "Going over your results",
        ],
      },
      {
        name: "Follow-up",
        sub: "After your first session",
        value: "1 hour",
        checks: [
          "For returning clients",
          "Fully clothed, on the table",
          "In the studio",
        ],
      },
    ],
    prep: {
      note: "Bring up to 10 things you use every day, like foods, drinks, supplements or body products. Dionna checks how your body responds to each one.",
      image: "/images/d2.jpg",
      alt: "Dionna sitting on the session table in her studio",
    },
    related: ["fascia", "emotional-release", "herbal"],
    faqs: [
      {
        q: "Does it hurt?",
        a: "No. Biomagnetic sessions are gentle and non-invasive. You lie fully clothed on the table while the magnets rest on your body.",
      },
      {
        q: "Which session should I book first?",
        a: "A first session, which takes about 2 hours. Follow-ups are 1 hour, for clients who've had a first session.",
      },
      FAQ.howMany,
      {
        q: "Can I come if I have a pacemaker or I'm pregnant?",
        a: "Biomagnetic sessions aren't suitable for anyone with an implanted electronic medical device (such as a pacemaker, ICD, insulin pump or nerve stimulator), or during pregnancy. If you're not sure, text Dionna before you book.",
      },
      FAQ.doctor,
      FAQ.hsa,
    ],
    cta: BOOK,
  },

  fascia: {
    overview:
      "Human Garage Fascia Maneuvers are a few simple movements and six breaths: slow, gentle work that helps your body let go of the tension, pain, stress and emotion it's been holding. Many people feel a difference in a single session.",
    goodFor: [
      { title: "Tension", text: "What your body has been holding onto" },
      { title: "Pain", text: "Slow, gentle movements at your pace" },
      { title: "Stress", text: "Movement led by your breath" },
      { title: "Held emotion", text: "Letting go of what's been stored" },
      { title: "Mouth & jaw", text: "Release is part of this work" },
      {
        title: "Moving together",
        text: "Monthly group classes across the Valley",
      },
    ],
    fit: {
      good: [
        "Are holding tension, pain or stress in your body",
        "Want something gentle, at your own pace",
        "Would rather join from home on Zoom",
      ],
      other: {
        title: "Good to know",
        items: [
          "One-on-one sessions are 1 hour",
          "On Zoom you'll need a quiet space with room to move",
          "Group classes run monthly around the Valley",
        ],
      },
    },
    steps: {
      heading: ["How a session", "flows:"],
      items: [
        {
          label: "Book",
          title: "Studio or Zoom",
          text: "Your confirmation has the studio details or your Zoom link.",
        },
        {
          label: "Set up",
          title: "Find your space",
          text: "In the studio, or at home with room to move and your camera where Dionna can see you.",
        },
        {
          label: "Session",
          title: "Move and breathe",
          text: "A few simple movements and six breaths, guided at your pace.",
        },
        {
          label: "After",
          title: "Notice the difference",
          text: "Many people feel a difference in a single session.",
        },
        {
          label: "Ongoing",
          title: "Join a class",
          text: "Monthly group classes and workshops across the Valley.",
        },
      ],
    },
    options: [
      {
        name: "In the studio",
        sub: "One-on-one in Central Phoenix",
        value: "1 hour",
        featured: true,
        checks: [
          "Guided movement and breath",
          "At your pace",
          "Mouth and jaw release, as part of the work",
        ],
      },
      {
        name: "On Zoom",
        sub: "One-on-one from home",
        value: "1 hour",
        checks: [
          "Zoom link in your confirmation",
          "A quiet space with room to move",
          "Camera set so Dionna can see you",
        ],
      },
      {
        name: "Group classes",
        sub: "Across the Valley",
        value: "Monthly",
        checks: [
          "Move and breathe with others",
          "Often at partner studios",
          "Dates on the Events page",
        ],
        cta: { text: "See upcoming classes", href: "/events" },
      },
    ],
    prep: {
      note: "On Zoom? Find a quiet space with room to move, and set your camera so Dionna can see you.",
      image: "/images/d5.jpg",
      alt: "Dionna smiling in a leather chair in her studio",
    },
    related: ["mouth-jaw", "biomagnetic", "classes"],
    faqs: [
      {
        q: "Is it a massage?",
        a: "No. Human Garage Fascia Maneuvers are gentle movements and breathing that Dionna guides you through, at your pace.",
      },
      {
        q: "Does it hurt?",
        a: "No. Fascia maneuvers are slow, gentle and done at your pace.",
      },
      FAQ.online,
      {
        q: "Is mouth and jaw release included?",
        a: "Mouth and jaw fascia release is part of Fascia Maneuvers work, so you book it as a Fascia session.",
      },
      {
        q: "Are there group classes?",
        a: "Yes. Monthly group fascia classes and workshops across the Valley, often with partner studios. Dates are on the Events page.",
      },
      FAQ.howMany,
      FAQ.hsa,
    ],
    cta: BOOK,
  },

  "emotional-release": {
    overview:
      "Emotional Trauma Release is a quiet, supported space to let go of what your body has been holding onto. Dionna works with essential oils or Bach flower remedies to help release stored stress, tension and emotion, at a pace that feels safe for you.",
    goodFor: [
      { title: "Stored stress", text: "Stress that's settled into the body" },
      { title: "Tension", text: "What your body has been holding onto" },
      { title: "Emotion", text: "Feelings you'd like to let go of" },
    ],
    fit: {
      good: [
        "Are carrying stress or emotion you'd like to let go of",
        "Want a quiet, supported space",
        "Prefer to go at a pace that feels safe for you",
      ],
      other: {
        title: "Good to know",
        items: [
          "This is wellness support, not counseling or therapy",
          "It can sit alongside counseling or therapy, but doesn't replace them",
          "Sessions are in the studio",
        ],
      },
    },
    steps: {
      heading: ["A quiet space,", "at your pace."],
      items: [
        {
          label: "Book",
          title: "Choose your way",
          text: "Essential oils (up to 2 hours) or Bach flowers (about 1.5 hours).",
        },
        {
          label: "Arrive",
          title: "Settle in",
          text: "A quiet, supported space in the studio.",
        },
        {
          label: "Session",
          title: "Let go, gently",
          text: "Dionna works with oils or Bach flower remedies, at a pace that feels safe for you.",
        },
        {
          label: "After",
          title: "Alongside your care",
          text: "Wellness support that can sit alongside counseling or therapy.",
        },
      ],
    },
    options: [
      {
        name: "With essential oils",
        sub: "In the studio",
        prefix: "Up to",
        value: "2 hours",
        featured: true,
        checks: [
          "A quiet, supported space",
          "Essential oils",
          "At a pace that feels safe for you",
        ],
      },
      {
        name: "With Bach flowers",
        sub: "In the studio",
        prefix: "About",
        value: "1.5 hours",
        checks: [
          "A quiet, supported space",
          "Bach flower remedies",
          "At a pace that feels safe for you",
        ],
      },
    ],
    related: ["biomagnetic", "fascia", "herbal"],
    faqs: [
      {
        q: "Is this counseling or therapy?",
        a: "No. It's wellness support. It can sit alongside counseling or therapy, but it doesn't replace them.",
      },
      {
        q: "Oils or Bach flowers: which should I choose?",
        a: "Both help release stored stress, tension and emotion. A session with essential oils takes up to 2 hours; with Bach flowers, about 1.5 hours. Not sure? Text Dionna before you book.",
      },
      FAQ.online,
      FAQ.hsa,
      FAQ.reschedule,
    ],
    cta: BOOK,
  },

  "babies-children": {
    overview:
      "Dionna sees babies and children from 4 weeks old, and works with autistic children and adults too. Sessions are gentle and go at each person's pace, and a parent or guardian stays in the room the whole time for anyone under 18.",
    fit: {
      good: [
        "Have a little one 4 weeks or older",
        "Are booking for an autistic child or adult",
        "Can stay in the room for the whole session",
        "Want a gentle session at your child's pace",
      ],
      other: {
        title: "Good to know",
        items: [
          "A parent or guardian signs the consent form when booking",
          "A parent or guardian stays in the room for anyone under 18",
          "Sessions are in the studio",
        ],
      },
    },
    steps: {
      heading: ["Gentle sessions", "for little ones."],
      items: [
        {
          label: "Book",
          title: "Book and sign",
          text: "A parent or guardian signs the consent form when booking.",
        },
        {
          label: "Arrive",
          title: "Settle in together",
          text: "You stay in the room the whole time.",
        },
        {
          label: "Session",
          title: "Gentle, at their pace",
          text: "Sessions go at your child's pace.",
        },
      ],
    },
    testimonial: {
      quote: MOM_TESTIMONIAL,
      image: "/images/kids-forehead.jpg",
      alt: "Dionna placing a small magnet on a young boy's forehead as he smiles",
    },
    related: ["biomagnetic", "emotional-release", "herbal"],
    faqs: [
      {
        q: "How young can my child be?",
        a: "Dionna sees babies and children from 4 weeks old.",
      },
      {
        q: "Do I stay in the room?",
        a: "Yes. A parent or guardian stays in the room the whole time for anyone under 18.",
      },
      {
        q: "Do you work with autistic children and adults?",
        a: "Yes. Dionna works with autistic children and adults. Sessions go at each person's pace and can be kept to a length that feels manageable for them, and a parent or guardian stays in the room for anyone under 18. If you'd like to talk it through first, text Dionna before you book.",
      },
      {
        q: "Is there a form to sign?",
        a: "Yes. A parent or guardian signs the consent form when booking.",
      },
      FAQ.hsa,
    ],
    cta: { text: "Book now", href: BOOK_HREF },
  },

  "mouth-jaw": {
    overview:
      "Mouth & Jaw Fascia Release is gentle fascia work for the mouth and jaw. It's close to Dionna's heart after her own experience with trigeminal neuralgia, and it's part of a Fascia Maneuvers session.",
    fit: {
      good: [
        "Are holding tension in your mouth or jaw",
        "Want slow, gentle work at your pace",
      ],
      other: {
        title: "Good to know",
        items: [
          "Booked as part of a Fascia Maneuvers session",
          "One-on-one sessions are 1 hour",
          "In the studio",
        ],
      },
    },
    prep: {
      note: "Mouth and jaw release is booked as a Fascia Maneuvers session, so the same list applies.",
      image: "/images/d1.jpg",
      alt: "Dionna sitting in a leather chair in her studio",
    },
    related: ["fascia", "biomagnetic", "emotional-release"],
    faqs: [
      {
        q: "How do I book it?",
        a: "Book a Fascia Maneuvers session. Mouth and jaw release is part of that work.",
      },
      {
        q: "Does it hurt?",
        a: "No. Fascia work is slow, gentle and done at your pace.",
      },
      FAQ.hsa,
    ],
    cta: BOOK,
  },

  herbal: {
    overview:
      "As a Certified Herbalist, Dionna can bring herbal knowledge into your sessions and share simple things you can do at home between visits.",
    fit: {
      good: [
        "Want herbal knowledge brought into your sessions",
        "Would like simple things to do at home between visits",
      ],
      other: {
        title: "Good to know",
        items: [
          "Herbal support is part of your sessions",
          "Keep working with your doctor, and talk to them before changing any medication",
        ],
      },
    },
    related: ["biomagnetic", "emotional-release", "fascia"],
    faqs: [
      {
        q: "Is herbal support a separate session?",
        a: "It's brought into your sessions. Text Dionna to ask about it.",
      },
      FAQ.doctor,
    ],
    cta: BOOK,
  },

  classes: {
    overview:
      "Monthly group fascia classes and workshops across the Valley, often with partner studios. A chance to move and breathe with others.",
    fit: {
      good: [
        "Like moving and breathing with others",
        "Want to try fascia work in a group",
      ],
      other: {
        title: "Good to know",
        items: [
          "Classes are monthly",
          "Held at partner studios around the Valley",
          "Dates and tickets are on the Events page",
        ],
      },
    },
    related: ["fascia", "mouth-jaw", "biomagnetic"],
    faqs: [
      {
        q: "Where are classes held?",
        a: "Across the Valley, often with partner studios. Each class's place is on the Events page.",
      },
      {
        q: "How often are there classes?",
        a: "Monthly.",
      },
      {
        q: "Can I work with Dionna one-on-one instead?",
        a: "Yes. Fascia Maneuver one-on-one sessions are 1 hour, in the studio or on Zoom.",
      },
    ],
    cta: { text: "See upcoming events", href: "/events" },
  },

  training: {
    overview:
      "Dionna offers continuing, advanced training in Biomagnetic Adjustment Therapy for practitioners who are already certified and experienced.",
    fit: {
      good: [
        "Are a certified Biomagnetic practitioner",
        "Have experience and want to keep growing your practice",
      ],
      other: {
        title: "Good to know",
        items: [
          "This training is for certified, experienced practitioners only",
          "It isn't a first certification",
          "Text Dionna to ask about the next training",
        ],
      },
    },
    related: ["biomagnetic", "herbal", "classes"],
    faqs: [
      {
        q: "Who is the training for?",
        a: "Certified, experienced Biomagnetic practitioners. It's continuing, advanced training, not a first certification.",
      },
      {
        q: "Who teaches it?",
        a: "Dionna, a Biomagnetic practitioner and instructor who has worked with clients since 2020.",
      },
      {
        q: "When is the next training?",
        a: "Text Dionna to ask about the next training.",
      },
    ],
    cta: { text: "Ask about the next training", href: TEXT_DIONNA },
  },
};
