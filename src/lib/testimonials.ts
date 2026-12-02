/** Client words, shared with Dionna's permission. Add new ones here; keep
 *  them as written, with only the name or initials the client agreed to. */
export type Testimonial = {
  quote: string;
  name: string;
  detail: string;
  /** Shown in the round badge; leave out to show the lotus. */
  initials?: string;
};

/** From a mom, about sessions for herself and her daughter. Also shown on
 *  the Babies & Children page. */
export const MOM_TESTIMONIAL: Testimonial = {
  quote:
    "Hey Dionna, I just wanted to say thank you. Words cannot fully express how thankful I am to have found you and this type of therapy. Therapy has made a difference in my life. As well as my daughter. To finally get answers, and how we are able to pinpoint the issue has been wonderful. I have tried so many different types of therapy for my daughter and I have to say this one has been the best for her! And for myself as well. I thank Jehovah every day for you!",
  name: "A client and mom",
  detail: "Sessions for herself and her daughter",
};

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "I love my biomagnetic adjustment sessions. I can usually tell when I'm really needing one. Sometimes I feel like I'm carrying so much mentally and emotionally that I'm on the verge of a breakdown, and then I have a session and feel like I can finally take a deep breath again. I leave feeling calmer, lighter, and like I've released so much of what I was holding onto. I also love how individualized each session is and how it seems to target exactly what my body needs at that time. It's become something I really value and look forward to!",
    name: "E.S.",
    initials: "ES",
    detail: "Biomagnetic Adjustment Therapy",
  },
  {
    quote:
      "Dionna, I just want to say how grateful I am for you and my experience with BMA therapy. It has helped me become so much more aware of my body and understand how the foods I eat, everyday stress, and other things affect how I feel. I love the feeling of being recharged and reset after each session. It's like giving my body a chance to slow down, let go of the stress and negative energy I carry day to day, and restore a sense of balance. I've noticed a positive difference in my stress levels and overall well-being. I truly appreciate what you do and the care you put into helping others feel their best. Thank you!",
    name: "Biomagnetic client",
    detail: "Biomagnetic Adjustment Therapy",
  },
  {
    quote:
      "All four of our family members have experienced positive results with biomagnetic adjustments, especially in regard to emotional well being. Dionna is compassionate and generous with her knowledge when it comes to fascia release and herbal remedies, always sharing things we can do at home between visits to improve our well-being.",
    name: "K.M.",
    initials: "KM",
    detail: "Biomagnetic, fascia and herbal support",
  },
  MOM_TESTIMONIAL,
];
