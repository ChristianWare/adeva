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
    href: "/biomagnetic-therapy-phoenix",
    thumb: "/images/services/biomagnetic.jpg",
  },
  {
    label: "Fascia Maneuvers",
    href: "/fascia-maneuvers-phoenix",
    thumb: "/images/services/fascia.jpg",
  },
  {
    label: "Emotional Release",
    href: "/emotional-release-therapy-phoenix",
    thumb: "/images/services/emotional.jpg",
  },
  {
    label: "Babies & Children",
    href: "/babies-and-children",
    thumb: "/images/services/babies.jpg",
  },
  {
    label: "Mouth & Jaw Release",
    href: "/fascia-maneuvers-phoenix#mouth-and-jaw",
    thumb: "/images/services/jaw.jpg",
  },
  {
    label: "Herbal Support",
    href: "/services#herbal-support",
    thumb: "/images/services/herbal.jpg",
  },
  {
    label: "Classes & Workshops",
    href: "/events",
    thumb: "/images/services/classes.jpg",
  },
  {
    label: "Practitioner Training",
    href: "/events#training",
    thumb: "/images/services/training.jpg",
  },
];
