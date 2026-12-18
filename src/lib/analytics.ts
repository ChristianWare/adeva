/** The Analytics page's shapes and words, shared by the server (which
 *  asks Plausible, lib/plausible.ts) and the page. Safe for the browser. */

export const RANGES = [
  { key: "day", label: "Today" },
  { key: "yesterday", label: "Yesterday" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "month", label: "This month" },
  { key: "12mo", label: "12 months" },
] as const;

export type Range = (typeof RANGES)[number]["key"];

export const isRange = (v: unknown): v is Range =>
  RANGES.some((r) => r.key === v);

export type Totals = {
  visitors: number;
  pageviews: number;
  /** Percent. */
  bounceRate: number;
  /** Seconds. */
  visitDuration: number;
  viewsPerVisit: number;
  visits: number;
};

export type Point = {
  /** An hour ("2026-12-18 14:00:00"), a day or a month ("2026-12"). */
  date: string;
  visitors: number;
  pageviews: number;
  visits: number;
};

/** One line of a breakdown: its labels (e.g. the page, or the city and
 *  its state) and numbers, in the order the report asked for them. */
export type Row = { keys: string[]; values: number[] };

export type AnalyticsData = {
  range: Range;
  label: string;
  /** The days covered (Arizona), YYYY-MM-DD. */
  from: string;
  to: string;
  current: Totals;
  /** The same length of time just before, to compare with. */
  previous: Totals;
  series: Point[];
  /** Page: visitors, pageviews, bounce rate, visit time. */
  pages: Row[];
  /** Source: visitors, bounce rate. */
  sources: Row[];
  /** Country, code: visitors. */
  countries: Row[];
  /** State, country code: visitors. */
  regions: Row[];
  /** City, state: visitors. */
  cities: Row[];
  /** Device: visitors, percent. */
  devices: Row[];
  /** Page: visitors, visits. */
  entries: Row[];
  exits: Row[];
  /** Browser: visitors, percent. */
  browsers: Row[];
  /** Goal: times, visitors. */
  goals: Row[];
};

/** What the admin's /api/admin/analytics sends. */
export type AnalyticsReply =
  | {
      configured: true;
      site: string;
      live: number;
      data: AnalyticsData;
    }
  | { configured: false; site: string };
