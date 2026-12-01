/** Every service, as shown in the hero's rotating pills. `href` points at
 *  the page (or section) planned for it in the site plan. */
export type ServicePill = {
  label: string;
  href: string;
  thumb: string;
};

export const SERVICE_PILLS: ServicePill[] = [
  {
    label: "Biomagnetic Therapy",
    href: "/#",
    thumb: "/images/services/biomagnetic.jpg",
  },
  {
    label: "Fascia Maneuvers",
    href: "/#",
    thumb: "/images/services/fascia.jpg",
  },
  {
    label: "Emotional Release",
    href: "/#",
    thumb: "/images/services/emotional.jpg",
  },
  {
    label: "Babies & Children",
    href: "/#",
    thumb: "/images/services/babies.jpg",
  },
  {
    label: "Mouth & Jaw Release",
    href: "/#",
    thumb: "/images/services/jaw.jpg",
  },
  {
    label: "Herbal Support",
    href: "/#",
    thumb: "/images/services/herbal.jpg",
  },
  {
    label: "Classes & Workshops",
    href: "/#",
    thumb: "/images/services/classes.jpg",
  },
  {
    label: "Practitioner Training",
    href: "/#",
    thumb: "/images/services/training.jpg",
  },
];
