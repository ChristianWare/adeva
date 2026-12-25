/** The words for the admin's help: the welcome tour, the tips behind the
 *  "?" on each page, and the setup checklist on Today. Kept together so
 *  they're easy to change. Safe to import anywhere. */

export type TourStep = {
  /** The nav link to point at (its href), "help" for the Help button, or
   *  nothing for a card in the middle of the screen. */
  target?: string;
  title: string;
  text: string;
};

export const TOUR: TourStep[] = [
  {
    title: "Welcome to your admin",
    text: "A quick look around: it takes about a minute. You can skip at any time and watch it again from Help.",
  },
  {
    target: "/admin",
    title: "Today",
    text: "Your day at a glance: what's new since you last signed in (bookings and event sign-ups), today's sessions, the week ahead, and anything that needs you.",
  },
  {
    target: "/admin/bookings",
    title: "Bookings",
    text: "Every session in one table. Tap a column heading to sort it, and use the page numbers at the bottom. Open a booking to see the client, their forms and your private notes, or to take a payment: a link they pay online, or a card over the phone. Every payment emails the client a PDF receipt on its own.",
  },
  {
    target: "/admin/calendar",
    title: "Calendar",
    text: "Your sessions laid out by week, so you can see where you're busy at a glance.",
  },
  {
    target: "/admin/clients",
    title: "Clients",
    text: "Everyone who has booked, with their visit history and what they've paid. Each client's intake form is here too: view it or download the PDF.",
  },
  {
    target: "/admin/events",
    title: "Events",
    text: "Classes and workshops. Create one here and the website sells the tickets for you.",
  },
  {
    target: "/admin/payments",
    title: "Payments",
    text: "Deposits paid online, balances paid at the visit, and anything still owed. Download a month, or the whole year for your accountant, as a spreadsheet.",
  },
  {
    target: "/admin/hours",
    title: "Hours & time off",
    text: "When clients can book you. Add a holiday or a trip here, so nobody books those days.",
  },
  {
    target: "/admin/settings",
    title: "Settings",
    text: "Your Square connection, which is how deposits reach your bank, plus your studio address and Zoom link for clients' emails, your business details, booking policy and reminders.",
  },
  {
    target: "help",
    title: "Help is always here",
    text: "Tap Help for tips about the page you're on, or to watch this tour again.",
  },
];

/** The tips behind the "?" on each page. Matched by the longest path
 *  that fits, so /admin/bookings/123 gets the Bookings tips. */
export const PAGE_HELP: { path: string; title: string; tips: string[] }[] = [
  {
    path: "/admin",
    title: "Today",
    tips: [
      "New since you last signed in shows the bookings and event sign-ups that came in while you were away. Mark all as seen clears it.",
      "Today's sessions come next, then the rest of the week.",
      "Sessions count as done on their own once they're over. If someone didn't come, open the booking and tap No-show.",
      "Needs attention lists what's left for you: balances to collect, health notes to review and unsigned forms.",
      "Use Add booking for a session someone booked by text or phone. You can send them a payment link or take their card right there.",
      "You can book any day and time that's free, even on your day off: times clients can't book online are under Other times, with a note saying why.",
      "Use Block this day to keep a day from being booked online.",
    ],
  },
  {
    path: "/admin/bookings",
    title: "Bookings",
    tips: [
      "Open a booking to see the client, the session, the payment and their forms.",
      "Bookings made on your website arrive here on their own, with the deposit already paid.",
      "Tap a column heading to sort by it, and tap it again to flip the order. Ten bookings show per page.",
      "To delete several at once, tick the boxes beside them, then Delete. They go to Trash, in the menu, where you can restore them for 30 days.",
      "Booking family or doing a favor? In Add booking, switch on No charge: nothing is due, and their confirmation says No charge. Or use a discount code there.",
      "Inside a booking you can move it to a new time, mark a no-show, or take a payment: send a payment link, take a card over the phone, or mark it paid in person.",
      "A payment link stays open until it's paid. Copy link puts it on your clipboard to text them; it can also be emailed.",
      "Cancelling a booking that was paid in full can refund everything except the deposit to their card, through Square.",
      "Every payment emails the client a thank-you with their receipt attached as a PDF, on its own. There's nothing to switch on.",
      "Once nothing is owed, the Payment card shows the receipt, with Download PDF. While a balance is due, it doesn't show.",
      "Health & forms shows their Intake, Consent & Release form: good for a year. If it's missing, old or on the old wording, their confirmation and reminder emails ask them to fill it out. You can also copy the link to text them, or mark it signed on paper.",
      "Private notes are only for you. Clients never see them.",
    ],
  },
  {
    path: "/admin/calendar",
    title: "Calendar",
    tips: [
      "Each session shows on its day and time.",
      "Tap a session to open the booking.",
      "Time off you've added shows here too, so you can see when you're away.",
    ],
  },
  {
    path: "/admin/discount-codes",
    title: "Discount codes",
    tips: [
      "Make a code with New code: a percent or a dollar amount off, for sessions, event tickets or both.",
      "Clients type it on the booking page or at ticket checkout, under Have a discount code?",
      "For sessions, the deposit stays the same and the discount comes off what's due at the visit. If the new price is lower than the deposit, they pay just that. A code that brings it to $0 needs no card.",
      "Dates and limits are optional: when it can be used, which session or event dates it covers, the most uses, and uses per client (by email).",
      "Admin only codes work only in Add booking, never on the website. Good for a family code.",
      "Turn a code off to stop it at once. A code that's been used can't be deleted, so its records stay.",
      "The list shows how often each code was used and how much it took off.",
    ],
  },
  {
    path: "/admin/assets",
    title: "Brand assets",
    tips: [
      "Everything here is ready for social posts, flyers and Canva: the site's photos, your event photos, the logo, colors, fonts and a QR code.",
      "Each photo downloads as the original, or cropped for an Instagram post (square) or story (tall). The crop keeps the most important part of the photo, usually a face.",
      "Event photos lists the photos you uploaded to your events, newest event first.",
      "The logo comes three ways (on one line, stacked like the studio door, or the lotus alone) in pine green, deep brown, caramel, ink and white, as a PNG for posts or an SVG for a printer.",
      "Tap Copy beside a color to paste its exact code into Canva.",
      "Add the fonts in Canva under Brand Kit, Fonts (Canva Pro), or install them by opening the file.",
      "The QR code opens the booking page. Download it for flyers and event tables.",
    ],
  },
  {
    path: "/admin/history",
    title: "Change history",
    tips: [
      "Every change made in the admin is listed here, newest first: who made it, when, and what it was.",
      "Tap Everyone or a name to see one person's changes, and Bookings, Clients and so on to see one part of the admin.",
      "Tap what was changed to open it. Something deleted for good stays listed, without the link.",
      "Bookings, clients and events also have a History card on their own page.",
      "Bookings and ticket sales made on the website aren't listed: only changes made in the admin.",
      "Changes are kept for two years.",
    ],
  },
  {
    path: "/admin/trash",
    title: "Trash",
    tips: [
      "Bookings, clients and events you delete wait here for 30 days, then they're deleted for good on their own.",
      "Open anything to see it as it was. Restore and Delete for good are at the top.",
      "Tick the boxes to restore or delete several at once. Empty trash deletes everything here for good.",
      "Restoring a client brings back the bookings that went with them. An event comes back as a draft, so it's off the site until you publish it.",
      "A booking only comes back if its time is still free. If someone has booked that time since, it stays here.",
      "Money paid for anything here, or deleted for good, stays in Payments and in your accountant's spreadsheet.",
      "Someone in Trash who books online again comes back on their own.",
    ],
  },
  {
    path: "/admin/clients",
    title: "Clients",
    tips: [
      "Everyone who has booked is listed. Tap a column heading to sort, by name, last visit or number of visits.",
      "Open a client to see their contact details, visit history, health and goals, and signed forms.",
      "View form opens their signed Intake, Consent & Release form; PDF downloads it. Both are only for your login.",
      "No form, or one over a year old? Their next confirmation and reminders ask for it, or Copy link to text it. They get a copy as a PDF, and you get a note when it's signed.",
      "Use Add a client for someone who booked by text or phone.",
      "To delete clients, tick the boxes beside their names, then Delete. Their bookings go to Trash with them, and you can restore them all from Trash for 30 days. Money they paid stays in Payments.",
      "Import from Square brings in your Square customers: in Square, export your customers as a CSV, then choose that file here. You see who'll be added before anything is saved. Anyone already here isn't added twice, and nothing they have is changed.",
      "Notes, on each client's page, are for your own notes about them. Square's notes come over here when you import. Only your login sees them.",
    ],
  },
  {
    path: "/admin/events",
    title: "Events",
    tips: [
      "Create an event with a title, date, place, photos and tickets.",
      "An event stays a draft until you publish it. Then it shows on your website and people can buy tickets.",
      "About this event is a small word processor: pick Heading from the first box, and use the buttons for bold, lists and links. Text pasted from a document keeps its headings and lists. It's needed to publish.",
      "A red circle with an exclamation mark means an event still needs something, like more photos or its About text. The form shows the same mark on the section to fix.",
      "When an event is over it moves to Past events at the bottom of your Events page on its own, and its page says it has ended.",
      "Tickets bought on the site show under Payments.",
      "See attendees lists who's coming, with the names of anyone they bring. Tap a heading to sort the list.",
      'Add someone puts a person on the list yourself, like family or someone who paid you in person. Switch off No charge to record what they paid. You can email them the "You\'re in" confirmation.',
    ],
  },
  {
    path: "/admin/payments",
    title: "Payments",
    tips: [
      "Online is what clients paid when they booked: deposits and event tickets.",
      "At the visit is what you recorded in person: card, cash or Zelle.",
      "Still owed lists the balances you haven't collected from sessions that are over.",
      "Payment links and cards taken in the admin show as Card · Square. Refunds show as a minus amount.",
      "The download buttons save a month, or the whole year for your accountant, as a spreadsheet (CSV). It includes cash and Zelle, which Square doesn't know about.",
    ],
  },
  {
    path: "/admin/analytics",
    title: "Analytics",
    tips: [
      "Who visits your website, from Plausible: pick a time at the top, from Today to 12 months.",
      "Each number shows how it changed from the same length of time just before (green is better).",
      "Tap the i beside any number or list to see what it means and how to grow it.",
      "Bookings from the website counts the bookings people paid for online.",
      "Your own visits to the admin, and clients opening their pay links, receipts or forms, aren't counted.",
    ],
  },
  {
    path: "/admin/hours",
    title: "Hours & time off",
    tips: [
      "Studio hours are the days and times clients can book you. Each open day has its own times, like Monday 12pm to 2pm and Wednesday to Friday 11am to 5pm. Save them and the booking page and the website's hours update.",
      "Notice to book and How far ahead set how soon, and how far out, people can book online.",
      "Add time off for holidays and trips with Whole days. For a meeting or appointment, choose Part of a day and the times: clients can't book anything that runs into it.",
      "Time off only stops online booking. You can still book a client then, or on a day you're closed, from Add booking: those times are under Other times.",
      "Bookings you already have stay when you add time off or change your hours.",
    ],
  },
  {
    path: "/admin/settings",
    title: "Settings",
    tips: [
      "Square payments is how deposits reach your bank. Connect your own Square account here.",
      "Studio & Zoom: the studio's full address and your Zoom link. Clients only get them in their emails after booking, never on the website.",
      "Business details: your text line, email and area. Save them and the whole website, your emails and receipts update.",
      "Booking policy: the words clients see before paying and in their emails. Changing them doesn't change how refunds work. Event tickets has the line for paid events, shown at checkout and in the ticket email.",
      "Your login: add your email once (we send a code to check it). Then Change password emails you a code to finish, and Forgot password? on the sign-in page emails you a link.",
      "Before you come: the preparation list in confirmation and reminder emails, one item per line. Preview it in Emails.",
      "About page: the words of the Before this section on your About page (its heading, the facts in the slider and the paragraph beside the photo). Save and the page updates.",
      "You get an email when someone books online, pays a link, or signs their form.",
      "Reminders to clients go out by email every morning: 3 days before, the day before, and a thank-you the day after.",
      "Emails > See every email shows each email your website sends.",
    ],
  },
  {
    path: "/admin/emails",
    title: "Emails",
    tips: [
      "These are samples of every email your website sends. Real ones use the client's own details.",
      "Email me a copy sends the one you're looking at to your inbox, so you can see it in your email app.",
      "When you cancel, move or restore a booking, you choose whether the client gets an email. Payments always email a receipt.",
    ],
  },
];

export function helpFor(pathname: string) {
  const fits = PAGE_HELP.filter(
    (h) =>
      pathname === h.path ||
      (h.path !== "/admin" && pathname.startsWith(`${h.path}/`)),
  );
  fits.sort((a, b) => b.path.length - a.path.length);
  return fits[0] ?? PAGE_HELP[0];
}

/** The setup checklist on Today. `auto` steps tick themselves off; the
 *  rest she ticks by hand. */
export type SetupStepId =
  "square" | "hours" | "timeoff" | "policy" | "event" | "booking";

export const SETUP: {
  id: SetupStepId;
  title: string;
  text: string;
  href: string;
  link: string;
  auto?: boolean;
}[] = [
  {
    id: "square",
    title: "Connect your Square account",
    text: "So deposits and ticket sales go straight to your bank.",
    href: "/admin/settings",
    link: "Open Settings",
    auto: true,
  },
  {
    id: "hours",
    title: "Check your weekly hours",
    text: "The days and times clients can book you.",
    href: "/admin/hours",
    link: "Open Hours",
  },
  {
    id: "timeoff",
    title: "Add any upcoming time off",
    text: "Holidays or trips, so nobody books those days.",
    href: "/admin/hours",
    link: "Open Hours",
  },
  {
    id: "policy",
    title: "Read your booking policy",
    text: "The deposit, cancellation and paid-in-full wording clients agree to. Change the words if they're not right.",
    href: "/admin/settings",
    link: "Open Settings",
  },
  {
    id: "event",
    title: "Create your first event",
    text: "A class or workshop, with tickets sold on your site.",
    href: "/admin/events/new",
    link: "Add event",
    auto: true,
  },
  {
    id: "booking",
    title: "Make a test booking",
    text: "Book a session on your website to see what clients see.",
    href: "/book",
    link: "Open booking page",
    auto: true,
  },
];

export const SETUP_IDS = SETUP.map((s) => s.id) as string[];
