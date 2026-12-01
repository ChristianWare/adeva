/** The address of each service's own page, by the service's id in the
 *  Services page list. Every link to a service page uses this. */
export const SERVICE_SLUGS = {
  biomagnetic: "biomagnetic-therapy",
  fascia: "fascia-maneuvers",
  "emotional-release": "emotional-trauma-release",
  "babies-children": "babies-and-children",
  "mouth-jaw": "mouth-and-jaw-fascia-release",
  herbal: "herbal-support",
  classes: "classes-and-workshops",
  training: "practitioner-training",
} as const;

export type ServiceId = keyof typeof SERVICE_SLUGS;

export const serviceHref = (id: ServiceId) => `/services/${SERVICE_SLUGS[id]}`;
