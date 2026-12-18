/** Dionna's Intake, Consent & Release form: her Myofascial Release &
 *  Biomagnetic waiver and her Biomagnetic consent, combined into one, in
 *  her words. Two phrases changed with her OK: "consent to be treated by"
 *  is "consent to receive sessions from", and "alternative treatment" is
 *  "alternative approach".
 *
 *  Each signed form keeps a copy of the wording on screen (see
 *  consentLines), so the signed copy shows exactly what the client agreed
 *  to, even after this wording changes. Change CONSENT_VERSION whenever
 *  the wording changes: everyone with an older form is asked to sign the
 *  new one at their next booking. */

export const CONSENT_VERSION = "2026-12";

/** A signed form is good for this long. */
export const FORM_VALID_DAYS = 365;

export const FORM_NAME = "Intake, Consent & Release";

export const WAIVER_TITLE =
  "Arizona Myofascial Release & Biomagnetic Adjustment Therapy: Informed Consent, Assumption of Risk, and Liability Waiver";

export const PRACTITIONER = "Dionna M. Carranza";

/** One part of the waiver. A line starting with "• " is a bullet. */
export type ConsentSection = { title: string; lines: string[] };

export const WAIVER: ConsentSection[] = [
  {
    title: "Purpose of services",
    lines: [
      "I voluntarily request and consent to receive wellness services from the Practitioner, which may include:",
      "• Myofascial Release Therapy",
      "• Biomagnetic Therapy / Biomagnetic Pair Therapy",
      "• Soft Tissue Manipulation",
      "• Wellness Coaching",
      "• Stress Reduction Techniques",
      "• Relaxation Techniques",
      "• Educational Wellness Services",
      "I understand that participation in any service is voluntary and that I may decline any technique or terminate a session at any time.",
    ],
  },
  {
    title: "Acknowledgment of non-medical services",
    lines: [
      "I understand and acknowledge that:",
      "• The Practitioner is not acting as a physician and is not providing medical diagnosis, medical treatment, or medical advice.",
      "• The services provided are complementary wellness services intended to support general wellness, relaxation, stress reduction, mobility, and overall well-being.",
      "• Biomagnetic Adjustment Therapy, wellness coaching, and myofascial release services are not intended to diagnose, treat, cure, or prevent any disease or medical condition.",
      "• No guarantees or promises have been made regarding specific results or outcomes.",
      "• I should consult with a licensed physician or qualified healthcare provider regarding any medical condition, symptom, diagnosis, or treatment.",
    ],
  },
  {
    title: "Health disclosure",
    lines: [
      "I certify that I have accurately disclosed all known medical conditions, injuries, surgeries, medications, implanted medical devices, pregnancy status, allergies, and any other health concerns that may affect my participation in these services.",
      "I agree to notify the Practitioner immediately if I experience discomfort, pain, dizziness, numbness, emotional distress, or any other adverse reaction during a session.",
    ],
  },
  {
    title: "Special notice regarding biomagnetic therapy",
    lines: [
      "I understand that biomagnetic therapy involves the placement of magnets on various areas of the body as part of a wellness practice.",
      "I understand that biomagnetic therapy is considered a complementary wellness modality and is not recognized as a substitute for conventional medical diagnosis or treatment.",
      "I understand that if I have a pacemaker, implanted electronic device, insulin pump, neurostimulator, or other electronic medical device, I must inform the Practitioner before receiving biomagnetic therapy.",
    ],
  },
  {
    title: "Informed consent for Bio-magnetic therapy",
    lines: [
      "Contraindications:",
      "• I have not had any treatment with chemotherapy lately",
      "• I have not received a Bypass",
      "• (in case of being a woman) I am NOT in the first 12 weeks of gestation",
      "• I do not have a pacemaker",
      "I have received the information that has been explained to me regarding the consent. I have had the opportunity to ask questions about Biomagnetic therapy. By signing below, I consent to the application of the therapy. I am stating that I understand all information that has been sufficiently explained to me.",
      `I also understand that I have the right to refuse part or all of the therapy at any time. I understand the energetic therapy plan and I consent to receive sessions from ${PRACTITIONER}, who knows that SHE IS NOT A PHYSICIAN but a BIOMAGNETIC THERAPIST and the therapy is an alternative application to my health, so it will not replace my doctor's treatment or substitute seeking advice and care by a licensed medical physician, but the therapy with magnets will only be a method in supporting my goal in promoting health.`,
      "I declare that I am not in any of the circumstances that are contraindicated, as specified in this document.",
      "The goals that I have written on this sheet above are the reasons why I have chosen an alternative approach such as Bio-magnetic therapy.",
      "I declare that I have honestly provided information on my health and physical state that could affect the therapy that will be given to me. Therefore, I have decided freely, voluntarily, and consciously to receive the therapy that I have been fully informed of and understand. All of my questions and concerns have been fully answered and addressed.",
    ],
  },
  {
    title: "Acknowledgment of risks",
    lines: [
      "I understand that participation in these services may involve certain risks, including but not limited to:",
      "• Temporary soreness",
      "• Tenderness",
      "• Bruising",
      "• Muscle discomfort",
      "• Fatigue",
      "• Emotional release",
      "• Lightheadedness",
      "• Temporary aggravation of existing conditions",
      "• Skin sensitivity",
      "• Unexpected physical or emotional responses",
      "I knowingly and voluntarily assume all risks associated with receiving these services.",
    ],
  },
  {
    title: "Release of liability",
    lines: [
      "In consideration for receiving these services, I hereby release, waive, discharge, and covenant not to sue the Practitioner, the Practitioner’s business, employees, contractors, volunteers, agents, successors, and assigns from any and all claims, demands, causes of action, liabilities, damages, losses, costs, expenses, or attorney fees arising from or related to my participation in these services.",
      "This release includes claims involving:",
      "• Personal injury",
      "• Emotional distress",
      "• Property damage",
      "• Economic loss",
      "• Physical discomfort",
      "• Any other alleged injury or damage",
      "except to the extent caused by gross negligence, reckless conduct, willful misconduct, or any conduct that cannot legally be waived under Arizona law.",
    ],
  },
  {
    title: "Covenant not to sue",
    lines: [
      "I agree that I will not initiate, maintain, or participate in any lawsuit, arbitration, complaint, or legal proceeding against the Practitioner arising from services received, except where prohibited by Arizona law.",
    ],
  },
  {
    title: "Hold harmless and indemnification",
    lines: [
      "I agree to indemnify, defend, and hold harmless the Practitioner and the Practitioner’s business from any claims, damages, liabilities, costs, or expenses arising from:",
      "• My failure to disclose relevant health information;",
      "• My violation of this Agreement; or",
      "• Claims brought by third parties arising from my actions.",
    ],
  },
  {
    title: "Arbitration agreement",
    lines: [
      "Any dispute arising out of or relating to services provided by the Practitioner shall first be submitted to mediation.",
      "If mediation is unsuccessful, the dispute shall be resolved through binding arbitration in the State of Arizona pursuant to the rules of the American Arbitration Association.",
      "Each party shall bear its own attorney fees and costs unless otherwise required by law or awarded by the arbitrator.",
    ],
  },
  {
    title: "Governing law",
    lines: [
      "This Agreement shall be governed and interpreted according to the laws of the State of Arizona.",
    ],
  },
  {
    title: "Severability",
    lines: [
      "If any provision of this Agreement is held invalid or unenforceable, all remaining provisions shall remain in full force and effect.",
    ],
  },
  {
    title: "Client acknowledgment",
    lines: [
      "I certify that:",
      "• I have carefully read this document.",
      "• I fully understand its contents.",
      "• I understand that I am waiving certain legal rights.",
      "• I have had the opportunity to ask questions.",
      "• I voluntarily agree to receive these services and sign this Agreement of my own free will.",
    ],
  },
];

/** Who the agreement is with, above the waiver. */
export const WAIVER_PARTIES = `Adeva4Wellness LLC · Practitioner Name: ${PRACTITIONER}`;

/** The box the client ticks. */
export const CONSENT_AGREE =
  "I have read this Informed Consent, Assumption of Risk, and Liability Waiver, including the arbitration agreement, and I agree to it.";

/** The photo and testimonial release: one of these two is chosen. */
export const PHOTO_QUESTION = "Photo and testimonial release (optional)";
export const PHOTO_YES =
  "I authorize the Practitioner to use testimonials, reviews, photographs, videos, or written statements that I voluntarily provide for educational or marketing purposes.";
export const PHOTO_NO =
  "I do NOT authorize the use of my testimonials, photographs, videos, or written statements.";

/** The wording saved with each signature, one string a line: "## " starts
 *  a heading, "• " a bullet. */
export function consentLines(): string[] {
  return [
    `## ${WAIVER_TITLE}`,
    WAIVER_PARTIES,
    ...WAIVER.flatMap((s) => [`## ${s.title}`, ...s.lines]),
    `## ${PHOTO_QUESTION}`,
    `Yes: ${PHOTO_YES}`,
    `No: ${PHOTO_NO}`,
    `## Agreement`,
    CONSENT_AGREE,
  ];
}

/** The short consent on forms signed before December 2026, for the few
 *  saved without their wording. */
export const LEGACY_CONSENT = [
  "Biomagnetic Adjustment Therapy, fascia maneuvers, emotional release work and herbal support are wellness practices, not medical care. Dionna does not diagnose any disease or condition, and sessions don't replace your doctor. Results are based on each individual and are not guaranteed.",
  "By signing, you confirm the health information above is true, you understand the risks described in the Informed Consent, Assumption of Risk and Liability Waiver, and you release Adeva4Wellness LLC as set out in that waiver.",
  "I've read and agree to the consent and waiver.",
];
