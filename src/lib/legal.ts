import { OTHER_CONDITIONS, POLICY, STOP_CONDITIONS } from "@/lib/bookingConfig";
import { CONTACT } from "@/lib/contact";

/** The Policies & Disclaimer and Privacy pages. Plain words, short
 *  sections. Wording rule for this site: never "cure", "treat", "heal" or
 *  "diagnose".
 *
 *  The event refund rule (48 hours) is a placeholder until Dionna confirms
 *  it. Have the final wording looked over by someone qualified. */

export type LegalBlock = { p: string } | { list: string[] } | { note: string };

export type LegalSection = { id: string; title: string; blocks: LegalBlock[] };

export type LegalPage = {
  title: string;
  lead: string;
  updated: string;
  facts: { label: string; value: string }[];
  sections: LegalSection[];
};

const UPDATED = "December 2026";
const BUSINESS = "Adeva4Wellness LLC";

export const POLICIES: LegalPage = {
  title: "Policies & Disclaimer",
  lead: "How booking, deposits, rescheduling and events work, and what a session with Dionna is and isn't. Please read this before your first visit.",
  updated: UPDATED,
  facts: [
    { label: "Reschedule", value: "Up to 24 hours ahead" },
    { label: "Deposit", value: "Holds your spot" },
    { label: "Questions", value: "Text Dionna" },
  ],
  sections: [
    {
      id: "booking",
      title: "Booking & deposits",
      blocks: [
        {
          p: "Sessions are booked online. A deposit, paid by card when you book, holds your time and goes toward your session. You'll see the session price and deposit at checkout before you pay.",
        },
        {
          p: "The rest is paid at your visit by card, cash, Zelle or HSA/FSA card, or you can pay it all when you book. Online sessions on Zoom are paid in full when you book, since there's no visit to pay at.",
        },
        {
          p: "Payments are handled by Square. HSA and FSA cards work like any other card.",
        },
      ],
    },
    {
      id: "rescheduling",
      title: "Rescheduling & cancelling",
      blocks: [
        { p: POLICY },
        {
          list: [
            "24 hours or more before your session: reschedule from the link in your confirmation email, and your deposit carries over.",
            "Cancelling at any time: you can cancel from the same link, but the deposit isn't refunded.",
            "Less than 24 hours before, or a missed session: deposits and payments aren't refunded.",
            "Paid in full ahead (you can choose to when booking, and Zoom sessions always are): cancel 24 hours or more ahead and everything except the deposit is refunded to your card.",
          ],
        },
        {
          p: "Running late or something came up? Text Dionna as soon as you can and she'll do her best to help.",
        },
      ],
    },
    {
      id: "events",
      title: "Events & classes",
      blocks: [
        {
          p: "Tickets for classes and workshops sold on this site can be refunded in full up to 48 hours before the event. After that, your ticket can be transferred to someone else: just text Dionna their name.",
        },
        {
          p: "Some events are hosted by a studio or partner and sell tickets on their own page. Those follow the host's refund policy.",
        },
        {
          p: "Everyone taking part in a group Fascia Maneuvers class signs the release form before class.",
        },
      ],
    },
    {
      id: "who-should-wait",
      title: "Before you book Biomagnetic",
      blocks: [
        {
          p: "Biomagnetic sessions use magnets placed on the body, so they aren't right for everyone. Please text Dionna before booking if any of these apply to you:",
        },
        { list: STOP_CONDITIONS },
        {
          p: "You'll also be asked about the following on your intake form. They don't stop a booking, but Dionna reviews them before your session:",
        },
        { list: OTHER_CONDITIONS },
      ],
    },
    {
      id: "children",
      title: "Babies & children",
      blocks: [
        {
          p: "Sessions are available from 4 weeks old. A parent or guardian books the session, signs the intake and consent form, and stays in the room for anyone under 18.",
        },
      ],
    },
    {
      id: "consent",
      title: "Intake & consent",
      blocks: [
        {
          p: `Before your first session you'll fill in one intake, consent and release form online. It covers your contact details, your goals, a health checklist, any medications or allergies, an emergency contact, and ${BUSINESS}'s informed consent, assumption of risk and liability waiver, including an arbitration agreement. You'll read it in full and sign it when you book.`,
        },
        {
          p: "The form is good for a year. After that, or if the form is updated, you'll get a link by email to sign the new one before your next session.",
        },
        {
          p: "Sharing photos or a testimonial is always optional: the form has a photo and testimonial release you can agree to or decline.",
        },
      ],
    },
    {
      id: "disclaimer",
      title: "Wellness disclaimer",
      blocks: [
        {
          note: "Results are based on each individual.",
        },
        {
          p: "Sessions with Dionna are complementary wellness services. They aren't medical care and aren't a replacement for your doctor, therapist or any care plan you're following. Dionna is not a medical provider and doesn't offer medical advice or prescribe anything.",
        },
        {
          p: "Keep seeing your healthcare providers, and don't stop or change any medication without talking to them. If you have a medical concern, contact your doctor. In an emergency, call 911.",
        },
        {
          p: "Testimonials on this site are the experiences of real clients, in their own words. They describe what happened for them and aren't a promise of any outcome for you.",
        },
        {
          p: "Products Dionna mentions or links to are shared because she uses and likes them. Some links may be referral links, and she may earn a small commission at no extra cost to you.",
        },
      ],
    },
    {
      id: "contact",
      title: "Questions",
      blocks: [
        {
          p: `Text Dionna at ${CONTACT.phoneDisplay} (texts only) or email ${CONTACT.email}. She's happy to help you decide whether a session is right for you before you book.`,
        },
      ],
    },
  ],
};

export const PRIVACY: LegalPage = {
  title: "Privacy",
  lead: "What we collect when you book, message or sign up, why we need it, and how we keep it safe. Your health details are seen by Dionna only, and we never sell your information.",
  updated: UPDATED,
  facts: [
    { label: "Health details", value: "Dionna only" },
    { label: "Card numbers", value: "Held by Square" },
    { label: "Selling data", value: "Never" },
  ],
  sections: [
    {
      id: "who",
      title: "Who we are",
      blocks: [
        {
          p: `This site is run by ${BUSINESS} ("we") in Phoenix, Arizona. This page explains how we handle the information you give us through the site, by text or by email.`,
        },
      ],
    },
    {
      id: "what",
      title: "What we collect",
      blocks: [
        {
          list: [
            "Contact details: your name, email, mobile number and, for sessions, your date of birth and address.",
            "Booking details: the session, date and time you choose, and any notes you leave.",
            "Intake and consent: your goals, your answers to the health checklist, an emergency contact, your signature and, for a child's session, the child's name and date of birth.",
            "Messages: anything you send through the contact form, by text or by email.",
            "Event sign-ups: your name and email, and how many tickets you bought.",
          ],
        },
        {
          p: "Card payments are taken by Square. Your full card number goes straight to Square and is never stored on this site or seen by us.",
        },
      ],
    },
    {
      id: "use",
      title: "How we use it",
      blocks: [
        {
          list: [
            "To book, confirm and remind you about your sessions and events.",
            "To prepare for your session safely, using your intake form.",
            "To take payments and keep business records.",
            "To answer your questions.",
          ],
        },
        {
          p: "We don't use your information for advertising, and we don't sell or rent it to anyone.",
        },
      ],
    },
    {
      id: "health",
      title: "Your health information",
      blocks: [
        {
          p: "Your intake form and health answers are the most private things you share with us, so they're handled with extra care:",
        },
        {
          list: [
            "Only Dionna can see them. Anyone who helps run the website can't open them.",
            "They're stored securely with your client record, and a signed copy of your form is saved there.",
            "They're never sent by email or text, and never used for marketing.",
          ],
        },
      ],
    },
    {
      id: "sharing",
      title: "Who else handles it",
      blocks: [
        {
          p: "A few trusted services help run bookings. Each one only gets what it needs to do its job:",
        },
        {
          list: [
            "Square, to take deposits, payments and event tickets.",
            "Google Calendar, so your appointment time and name appear on Dionna's calendar.",
            "Zoom, to create the link for an online session.",
            "Our email and text message providers, to send confirmations and reminders.",
            "Our website host, which stores the site and its records.",
          ],
        },
        {
          p: "We may also share information if the law requires it.",
        },
      ],
    },
    {
      id: "messages",
      title: "Texts & emails",
      blocks: [
        {
          p: "When you book, you'll get a confirmation and reminders by email, and by text once texting is set up. These are about your appointments only.",
        },
        {
          list: [
            "Message frequency varies with your bookings, usually a few messages per appointment.",
            "Message and data rates may apply.",
            "Reply STOP to stop texts at any time, or HELP for help.",
            "Your mobile number and text consent are never shared with anyone for their marketing.",
          ],
        },
      ],
    },
    {
      id: "cookies",
      title: "Cookies & site visits",
      blocks: [
        {
          p: "The site uses only what it needs to work, like remembering where you are in the booking steps. We don't use advertising cookies or track you across other sites. We may count page visits to learn which pages are helpful, without identifying who you are.",
        },
      ],
    },
    {
      id: "keeping",
      title: "How long we keep it",
      blocks: [
        {
          p: "We keep your client record, including your signed form, for as long as you're a client and for as long afterwards as we need it for our business and legal records. Messages from the contact form are kept only as long as needed to answer you.",
        },
      ],
    },
    {
      id: "choices",
      title: "Your choices",
      blocks: [
        {
          p: `You can ask for a copy of the information we hold about you, ask us to correct it, or ask us to delete it where we're not required to keep it. Email ${CONTACT.email} and we'll reply within 30 days.`,
        },
      ],
    },
    {
      id: "children",
      title: "Children",
      blocks: [
        {
          p: "Information about a child is only given to us by their parent or guardian when booking, and is handled the same careful way. The site isn't meant for children to use on their own.",
        },
      ],
    },
    {
      id: "changes",
      title: "Changes & contact",
      blocks: [
        {
          p: `If this page changes, we'll update the date at the top. Questions about your privacy? Email ${CONTACT.email} or text ${CONTACT.phoneDisplay}.`,
        },
      ],
    },
  ],
};
