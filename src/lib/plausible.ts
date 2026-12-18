import "server-only";
import { cacheLife } from "next/cache";
import { addDays } from "@/lib/admin/data";
import { todayAZ } from "@/lib/bookingTimes";
import {
  RANGES,
  type AnalyticsData,
  type Range,
  type Row,
  type Totals,
} from "@/lib/analytics";

/** Website traffic from Plausible's Stats API, for the admin's Analytics
 *  page. The same reports as Nier's analytics page, with the dates worked
 *  out in Arizona time (the site's time zone in Plausible).
 *
 *  Needs, in Vercel (and .env.local to see it locally):
 *    PLAUSIBLE_API_KEY  a Stats API key (Plausible > Account > API keys)
 *    PLAUSIBLE_SITE_ID  adeva4wellness.com */

const HOST = (process.env.PLAUSIBLE_HOST || "https://plausible.io").replace(
  /\/$/,
  "",
);

export const plausibleConfigured = () =>
  Boolean(process.env.PLAUSIBLE_API_KEY && process.env.PLAUSIBLE_SITE_ID);

export const plausibleSite = () =>
  process.env.PLAUSIBLE_SITE_ID || "adeva4wellness.com";

type Query = Record<string, unknown>;
type Result = { dimensions: string[]; metrics: number[] };
type Reply = { results?: Result[]; meta?: { time_labels?: string[] } };

/** One Stats API v2 query. Null when it didn't work (logged). */
async function query(body: Query): Promise<Reply | null> {
  try {
    const res = await fetch(`${HOST}/api/v2/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.PLAUSIBLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ site_id: plausibleSite(), ...body }),
      cache: "no-store",
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error(`[plausible] ${res.status}: ${text.slice(0, 300)}`);
      return null;
    }
    return (await res.json()) as Reply;
  } catch (error) {
    console.error("[plausible]", error);
    return null;
  }
}

/** People on the site right now (the last 5 minutes). */
async function realtime(): Promise<number> {
  try {
    const res = await fetch(
      `${HOST}/api/v1/stats/realtime/visitors?site_id=${encodeURIComponent(plausibleSite())}`,
      {
        headers: { Authorization: `Bearer ${process.env.PLAUSIBLE_API_KEY}` },
        cache: "no-store",
      },
    );
    if (!res.ok) return 0;
    return parseInt(await res.text(), 10) || 0;
  } catch {
    return 0;
  }
}

/* ---------- Date ranges, in Arizona days ---------- */

type Span = [string, string];

const monthStart = (day: string) => `${day.slice(0, 7)}-01`;

/** The first day of the month `n` months before `day`'s month. */
function monthsBack(day: string, n: number) {
  const [y, m] = day.split("-").map(Number);
  const i = y * 12 + (m - 1) - n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01`;
}

const daysIn = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

/** The range asked for, and the one before it of the same length, to
 *  compare with. */
export function spansFor(range: Range, today = todayAZ()): [Span, Span] {
  const yesterday = addDays(today, -1);
  switch (range) {
    case "day":
      return [
        [today, today],
        [yesterday, yesterday],
      ];
    case "yesterday":
      return [
        [yesterday, yesterday],
        [addDays(today, -2), addDays(today, -2)],
      ];
    case "7d":
      return [
        [addDays(today, -6), today],
        [addDays(today, -13), addDays(today, -7)],
      ];
    case "30d":
      return [
        [addDays(today, -29), today],
        [addDays(today, -59), addDays(today, -30)],
      ];
    case "month": {
      // This month so far, and the same days of last month.
      const start = monthStart(today);
      const prevStart = monthsBack(today, 1);
      const day = Math.min(
        Number(today.slice(8)),
        daysIn(prevStart.slice(0, 7)),
      );
      return [
        [start, today],
        [prevStart, `${prevStart.slice(0, 8)}${String(day).padStart(2, "0")}`],
      ];
    }
    case "12mo":
      // This month and the 11 before it, and the year before that.
      return [
        [monthsBack(today, 11), today],
        [monthsBack(today, 23), addDays(monthsBack(today, 11), -1)],
      ];
  }
}

const intervalFor = (range: Range) =>
  range === "day" || range === "yesterday"
    ? "hour"
    : range === "12mo"
      ? "month"
      : "day";

/* ---------- The reports ---------- */

const TOTALS = [
  "visitors",
  "pageviews",
  "bounce_rate",
  "visit_duration",
  "views_per_visit",
  "visits",
] as const;

async function totals(span: Span): Promise<Totals> {
  const r = (await query({ metrics: TOTALS, date_range: span }))?.results?.[0]
    ?.metrics;
  return {
    visitors: r?.[0] ?? 0,
    pageviews: r?.[1] ?? 0,
    bounceRate: r?.[2] ?? 0,
    visitDuration: r?.[3] ?? 0,
    viewsPerVisit: r?.[4] ?? 0,
    visits: r?.[5] ?? 0,
  };
}

async function timeseries(span: Span, range: Range) {
  const interval = intervalFor(range);
  const reply = await query({
    metrics: ["visitors", "pageviews", "visits"],
    date_range: span,
    dimensions: [`time:${interval}`],
    include: { time_labels: true },
  });
  const rows = new Map(
    (reply?.results ?? []).map((r) => [r.dimensions[0], r.metrics]),
  );
  // Every hour, day or month in the range, with nothing as 0.
  const labels = reply?.meta?.time_labels ?? [...rows.keys()];
  return labels.map((date) => {
    const m = rows.get(date);
    return {
      date,
      visitors: m?.[0] ?? 0,
      pageviews: m?.[1] ?? 0,
      visits: m?.[2] ?? 0,
    };
  });
}

/** A breakdown by one or more dimensions: the top 10, most visitors first. */
async function breakdown(
  span: Span,
  dimensions: string[],
  metrics: string[],
): Promise<Row[]> {
  const reply = await query({
    metrics,
    date_range: span,
    dimensions,
    order_by: [[metrics[0], "desc"]],
    pagination: { limit: 10 },
  });
  return (reply?.results ?? []).map((r) => ({
    keys: r.dimensions.map((d) => d ?? ""),
    values: r.metrics.map((v) => v ?? 0),
  }));
}

/** Everything the Analytics page shows for a range. Kept for 5 minutes,
 *  so moving between ranges is quick and Plausible isn't asked too often. */
export async function analyticsFor(
  range: Range,
  today: string,
): Promise<AnalyticsData> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });

  const [now, before] = spansFor(range, today);
  const [
    current,
    previous,
    series,
    pages,
    sources,
    countries,
    regions,
    cities,
    devices,
    entries,
    exits,
    browsers,
    goals,
  ] = await Promise.all([
    totals(now),
    totals(before),
    timeseries(now, range),
    breakdown(
      now,
      ["event:page"],
      ["visitors", "pageviews", "bounce_rate", "visit_duration"],
    ),
    breakdown(now, ["visit:source"], ["visitors", "bounce_rate"]),
    breakdown(now, ["visit:country_name", "visit:country"], ["visitors"]),
    breakdown(now, ["visit:region_name", "visit:country"], ["visitors"]),
    breakdown(now, ["visit:city_name", "visit:region_name"], ["visitors"]),
    breakdown(now, ["visit:device"], ["visitors", "percentage"]),
    breakdown(now, ["visit:entry_page"], ["visitors", "visits"]),
    breakdown(now, ["visit:exit_page"], ["visitors", "visits"]),
    breakdown(now, ["visit:browser"], ["visitors", "percentage"]),
    breakdown(now, ["event:goal"], ["events", "visitors"]),
  ]);

  return {
    range,
    label: RANGES.find((r) => r.key === range)!.label,
    from: now[0],
    to: now[1],
    current,
    previous,
    series,
    pages,
    sources,
    countries,
    regions,
    cities,
    devices,
    entries,
    exits,
    browsers,
    goals,
  };
}

/** People on the site right now. Kept for 30 seconds. */
export async function liveVisitors(): Promise<number> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 30, expire: 120 });
  return realtime();
}
