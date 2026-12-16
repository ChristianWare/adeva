import { serviceHref } from "@/lib/serviceLinks";

/** Every service, as shown in the hero's rotating pills. `href` points at
 *  the service's own page. */
export type ServicePill = {
  label: string;
  href: string;
  thumb: string;
};

export const SERVICE_PILLS: ServicePill[] = [
  {
    label: "Biomagnetic Adjustment Therapy",
    href: serviceHref("biomagnetic"),
    thumb: "/images/services/biomagnetic.jpg",
  },
  {
    label: "Fascia Maneuvers",
    href: serviceHref("fascia"),
    thumb: "/images/services/fascia.jpg",
  },
  {
    label: "Emotional Release",
    href: serviceHref("emotional-release"),
    thumb: "/images/services/emotional.jpg",
  },
  {
    label: "Babies & Children",
    href: serviceHref("babies-children"),
    thumb: "/images/services/babies.jpg",
  },
  {
    label: "Mouth & Jaw Release",
    href: serviceHref("mouth-jaw"),
    thumb: "/images/services/jaw.jpg",
  },
  {
    label: "Herbal Support",
    href: serviceHref("herbal"),
    thumb: "/images/services/herbal.jpg",
  },
  {
    label: "Classes & Workshops",
    href: serviceHref("classes"),
    thumb: "/images/services/classes.jpg",
  },
  {
    label: "Advanced Training",
    href: serviceHref("training"),
    thumb: "/images/services/training.jpg",
  },
];
