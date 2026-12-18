/** Discount codes: the shapes and the arithmetic, shared by the admin,
 *  the booking page, ticket checkout and the server. Which codes exist
 *  and whether one can be used is in lib/discountCodes.ts. */

export type DiscountKind = "percent" | "amount";
export type AppliesTo = "sessions" | "tickets" | "both";
export type UsableIn = "all" | "admin";

/** A code as the admin shows and edits it. */
export type AdminDiscount = {
  id: string;
  code: string;
  name: string;
  kind: DiscountKind;
  percentOff: number | null;
  /** Dollars off (amount codes). */
  amountOff: number | null;
  /** Dollars: the most a percent code takes off. */
  maxOff: number | null;
  appliesTo: AppliesTo;
  sessionIds: string[];
  eventId: string | null;
  bookFrom: string | null;
  bookUntil: string | null;
  forFrom: string | null;
  forUntil: string | null;
  maxUses: number | null;
  maxPerClient: number | null;
  usableIn: UsableIn;
  active: boolean;
  notes: string;
  /** Times used, and the dollars it has taken off so far. */
  uses: number;
  given: number;
};

/** The part of a code the arithmetic needs. */
export type DiscountRule = {
  kind: DiscountKind;
  percentOff: number | null;
  amountOffCents: number | null;
  maxOffCents: number | null;
};

/** Cents a code takes off a price (in cents): never more than the price. */
export function centsOff(rule: DiscountRule, priceCents: number) {
  if (priceCents <= 0) return 0;
  const off =
    rule.kind === "percent"
      ? Math.round((priceCents * (rule.percentOff ?? 0)) / 100)
      : (rule.amountOffCents ?? 0);
  const capped =
    rule.kind === "percent" && rule.maxOffCents
      ? Math.min(off, rule.maxOffCents)
      : off;
  return Math.max(0, Math.min(capped, priceCents));
}

/** Sessions are priced in whole dollars, so their discount is too. */
export const dollarsOff = (rule: DiscountRule, priceDollars: number) =>
  Math.min(priceDollars, Math.round(centsOff(rule, priceDollars * 100) / 100));

const dollars = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;

/** "20% off", "20% off (up to $50)" or "$25 off". */
export function ruleLabel(rule: DiscountRule) {
  if (rule.kind === "percent") {
    return `${rule.percentOff ?? 0}% off${rule.maxOffCents ? ` (up to ${dollars(rule.maxOffCents)})` : ""}`;
  }
  return `${dollars(rule.amountOffCents ?? 0)} off`;
}

/** What the booking page and checkout get back for a code that works. */
export type CodeCheck =
  | { ok: true; code: string; label: string; rule: DiscountRule }
  | { ok: false; error: string };

/** A session's price with a code (Option A): the code comes off the
 *  price; the deposit stays the same unless the new price is lower; at
 *  $0 nothing is charged. `fullNow` is a Zoom session or paying in full. */
export function sessionTotals(
  price: number,
  deposit: number,
  fullNow: boolean,
  rule: DiscountRule | null,
) {
  const off = rule ? dollarsOff(rule, price) : 0;
  const after = price - off;
  const today = fullNow ? after : Math.min(deposit, after);
  return { off, price: after, today, atVisit: after - today };
}

/** The code as stored: capitals, letters, digits and dashes. */
export const cleanCode = (v: string) =>
  v
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 30);
