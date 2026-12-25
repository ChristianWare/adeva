import { FULL_PAYMENT_POLICY, POLICY } from "@/lib/bookingConfig";
import { CONTACT } from "@/lib/contact";
import { TICKET_POLICY } from "@/lib/tickets";
import { PREP } from "@/lib/prep";
import {
  DEFAULT_HOURS,
  daysText,
  hoursShort,
  hoursText,
  type StudioHours,
} from "@/lib/hours";

/** The details Dionna can change in the admin (Settings > Business
 *  details, Booking policy and About page, and Hours & time off) and that
 *  show across the site, in emails and on receipts. lib/siteSettings.ts loads them; pages and emails read
 *  them from there, and the browser through useSite(). */

export type SiteInfo = {
  /** Her text line, shown as 602-909-2776. */
  phone: string;
  /** The text link for that number (sms:+16029092776). */
  sms: string;
  email: string;
  /** Where the studio is, as the public pages say it. */
  area: string;
  /** The deposit and cancellation policy. */
  policy: string;
  /** The extra line for sessions paid in full. */
  fullPolicy: string;
  /** The policy for event tickets (paid events): at checkout and in the
   *  ticket email. */
  ticketPolicy: string;
  /** Studio hours (Hours & time off). */
  hours: StudioHours;
  /** "Before you come" in emails (Settings): what to do, one per line. */
  prepSteps: string;
  /** What Biomagnetic clients bring (the up-to-10 items). */
  prepBring: string;
  /** What to skip, one per line. */
  prepSkip: string;
  /** About page, "Before this" (Settings > About page): the heading. */
  beforeHeading: string;
  /** Its facts, one per line as "20+ years: As a cosmetologist". */
  beforeFacts: string;
  /** Its closing paragraph, beside the photo. */
  beforeText: string;
};

export const DEFAULT_SITE: SiteInfo = {
  phone: CONTACT.phoneDisplay,
  sms: CONTACT.sms,
  email: CONTACT.email,
  area: CONTACT.area,
  policy: POLICY,
  fullPolicy: FULL_PAYMENT_POLICY,
  ticketPolicy: TICKET_POLICY,
  hours: DEFAULT_HOURS,
  prepSteps: PREP.do.join("\n"),
  prepBring:
    "Bring up to 10 things you use every day (foods, drinks, supplements or body products)",
  prepSkip: PREP.avoid.join("\n"),
  beforeHeading:
    "From cosmetology to biomagnetism: more than twenty years of caring for clients taught me that people remember how you make them feel, and I still work that way.",
  beforeFacts: [
    "20+ years: As a cosmetologist before biomagnetism",
    "2020: The year I began working with clients",
    "4 weeks+: The youngest clients I see, with a parent in the room",
  ].join("\n"),
  beforeText:
    "My faith is at the center of everything I do. I see this work as a way to serve, and every person who walks through my door is welcomed with care.",
};

/** The lines of a "one per line" setting, without blanks. */
export const linesOf = (text: string) =>
  text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

/** The facts of "Before this": each line of the setting split at its first
 *  colon into the big part and the small part ("20+ years" and "As a
 *  cosmetologist…"). A line without a colon is left out. */
export const MAX_FACTS = 6;

export function factsOf(text: string) {
  return linesOf(text)
    .map((line) => {
      const at = line.indexOf(":");
      return at < 1
        ? null
        : { value: line.slice(0, at).trim(), label: line.slice(at + 1).trim() };
    })
    .filter((f): f is { value: string; label: string } => !!f?.label)
    .slice(0, MAX_FACTS);
}

/** "6029092776" (or any way it's typed) as 602-909-2776, or "" if it
 *  isn't a 10-digit US number. */
export function formatPhone(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  if (d.length !== 10) return "";
  return `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}`;
}

export const smsFor = (phone: string) =>
  `sms:+1${phone.replace(/\D/g, "").slice(-10)}`;

export const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** The policy for a booking, with the paid-in-full line once it's paid
 *  in full. */
export const sitePolicyFor = (site: SiteInfo, paid: number, price: number) =>
  paid > 0 && paid >= price ? `${site.policy} ${site.fullPolicy}` : site.policy;

/** In the site's written content, "Text Dionna" links point here, and
 *  linkFor() swaps in her current text link. */
export const TEXT_DIONNA = "sms:dionna";

export const linkFor = (href: string, site: SiteInfo) =>
  href === TEXT_DIONNA ? site.sms : href;

/** Written content with {phone}, {email}, {policy}, {fullPolicy},
 *  {hours} ("Wednesday to Friday, 11am to 5pm"), {hoursShort} ("Wed–Fri,
 *  11am–5pm"), {days} ("Wednesday to Friday") or {notice} ("24 hours")
 *  in it, filled in. */
export const fillSite = (text: string, site: SiteInfo) =>
  text
    .replaceAll("{phone}", site.phone)
    .replaceAll("{email}", site.email)
    .replaceAll("{policy}", site.policy)
    .replaceAll("{fullPolicy}", site.fullPolicy)
    .replaceAll("{hoursShort}", hoursShort(site.hours))
    .replaceAll("{hours}", hoursText(site.hours))
    .replaceAll("{days}", daysText(site.hours.days))
    .replaceAll("{notice}", `${site.hours.noticeHours} hours`);
