/** The consent wording on the booking form, word for word. Each signed
 *  intake keeps a copy of what was on screen (see lib/bookings.ts), so
 *  the signed copy in the admin shows exactly what the client agreed to,
 *  even if this wording changes later. */

export const CONSENT = [
  "Biomagnetic Adjustment Therapy, fascia maneuvers, emotional release work and herbal support are wellness practices, not medical care. Dionna does not diagnose any disease or condition, and sessions don't replace your doctor. Results are based on each individual and are not guaranteed.",
  "By signing, you confirm the health information above is true, you understand the risks described in the Informed Consent, Assumption of Risk and Liability Waiver, and you release Adeva4Wellness LLC as set out in that waiver.",
];

/** The box the client ticks. */
export const CONSENT_AGREE = "I've read and agree to the consent and waiver.";

/** The photo release question. */
export const PHOTO_QUESTION =
  "May Dionna share photos or words from your sessions (first name or initials only)?";
