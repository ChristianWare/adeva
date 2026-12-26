"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  RANGES,
  type AnalyticsData,
  type AnalyticsReply,
  type Range,
  type Row,
  type Totals,
} from "@/lib/analytics";
import { GOALS } from "@/lib/analyticsEvents";
import { Card, PageHead } from "../ui";
import { Bone } from "@/components/shared/Skeleton/Skeleton";
import ui from "../ui.module.css";
import styles from "./Analytics.module.css";
import TrafficChart, { type ChartMetric } from "./TrafficChart";

/* ---------- Words ---------- */

type Tone = "excellent" | "good" | "average" | "poor";

/** What each number means, and how to grow it: for Dionna, in plain
 *  words. Shown with the ⓘ beside it. */
const INSIGHTS: Record<
  string,
  { title: string; text: string; tip: string; scale?: [string, Tone][] }
> = {
  visitors: {
    title: "Visitors",
    text: "People who came to the website. Each person counts once, however many pages they look at.",
    tip: "Visitors grow with Google searches, your Google Business profile, Instagram posts with your booking link, and word of mouth.",
  },
  pageviews: {
    title: "Page views",
    text: "Every page opened. Many more page views than visitors means people are reading around, which is a good sign.",
    tip: "If it's close to the number of visitors, people see one page and leave. Links between the service pages, About and Book help them look around.",
  },
  bounceRate: {
    title: "Bounce rate",
    text: "People who opened one page and left without doing anything else. Lower is better.",
    tip: "A clear Book a session button near the top, quick pages, and pages that match what people searched for keep it down.",
    scale: [
      ["Under 30% excellent", "excellent"],
      ["30 to 55% good", "good"],
      ["55 to 70% average", "average"],
      ["Over 70% needs work", "poor"],
    ],
  },
  visitDuration: {
    title: "Visit time",
    text: "How long a visit lasts, on average. One to three minutes is good for a site people read before booking.",
    tip: "Clear session descriptions, photos of the studio and what to expect on a first visit keep people reading.",
    scale: [
      ["Over 3 min excellent", "excellent"],
      ["1 to 3 min good", "good"],
      ["30s to 1 min average", "average"],
      ["Under 30s needs work", "poor"],
    ],
  },
  viewsPerVisit: {
    title: "Pages per visit",
    text: "How many pages someone opens in one visit. Two to four is ideal: home, a service, then booking.",
    tip: "Each service page ending with a way to book guides people along.",
    scale: [
      ["Over 3 excellent", "excellent"],
      ["2 to 3 good", "good"],
      ["1.5 to 2 average", "average"],
      ["Under 1.5 needs work", "poor"],
    ],
  },
  visits: {
    title: "Visits",
    text: "Separate trips to the website. More visits than visitors means people come back.",
    tip: "People coming back often means they're thinking about booking: a reminder on Instagram can help them decide.",
  },
  pages: {
    title: "Top pages",
    text: "The pages with the most visitors. The Book page should be near the top.",
    tip: "If the home page has lots of visitors but Book has few, the way from one to the other may need to be clearer.",
  },
  sources: {
    title: "Where they come from",
    text: "Direct / None means they typed the address or used a bookmark. Google means a search. Instagram or Facebook means social media.",
    tip: "Few from Google means local search is worth work: your Google Business profile and reviews matter most.",
  },
  entries: {
    title: "Entry pages",
    text: "Where visits start: the first page people land on. Service pages here mean searches are finding them.",
    tip: "The pages people land on most deserve the clearest way to book.",
  },
  exits: {
    title: "Exit pages",
    text: "The last page people see before leaving.",
    tip: "If the Book page is a common exit, some people may stop before paying: worth checking it's clear and quick on a phone.",
  },
  devices: {
    title: "Devices",
    text: "Phone, tablet or computer.",
    tip: "Most people book on their phone, so the site and booking need to work well there.",
  },
  locations: {
    title: "Locations",
    text: "Where visitors are, worked out from their internet connection. City and state are close, not exact.",
    tip: "Mostly the Phoenix area is what you want: people far away are less likely to book a studio session.",
  },
  browsers: {
    title: "Browsers",
    text: "The app people view the site in, like Safari or Chrome.",
    tip: "Safari high on the list usually means iPhones.",
  },
  goals: {
    title: "Bookings from the website",
    text: `"${GOALS.bookingPaid}" counts bookings made on the website, once the deposit or full payment goes through.`,
    tip: "Compare it with Visitors: of everyone who came, how many booked.",
  },
};

/* ---------- Helpers ---------- */

const num = (n: number) => Math.round(n).toLocaleString("en-US");

const duration = (s: number) => {
  const sec = Math.round(s);
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const r = sec % 60;
  return r ? `${m}m ${r}s` : `${m}m`;
};

const pageName = (path: string) => (path === "/" ? "Home" : path);

const flag = (code: string) =>
  /^[A-Za-z]{2}$/.test(code)
    ? String.fromCodePoint(
        ...code
          .toUpperCase()
          .split("")
          .map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
      )
    : "";

function health(key: string, v: number): { text: string; tone: Tone } | null {
  if (key === "bounceRate") {
    if (v <= 30) return { text: "Excellent", tone: "excellent" };
    if (v <= 55) return { text: "Good", tone: "good" };
    if (v <= 70) return { text: "Average", tone: "average" };
    return { text: "Needs work", tone: "poor" };
  }
  if (key === "visitDuration") {
    if (v >= 180) return { text: "Excellent", tone: "excellent" };
    if (v >= 60) return { text: "Good", tone: "good" };
    if (v >= 30) return { text: "Average", tone: "average" };
    return { text: "Needs work", tone: "poor" };
  }
  if (key === "viewsPerVisit") {
    if (v >= 3) return { text: "Excellent", tone: "excellent" };
    if (v >= 2) return { text: "Good", tone: "good" };
    if (v >= 1.5) return { text: "Average", tone: "average" };
    return { text: "Needs work", tone: "poor" };
  }
  return null;
}

const toneClass: Record<Tone, string> = {
  excellent: styles.excellent,
  good: styles.good,
  average: styles.average,
  poor: styles.poor,
};

/* ---------- Small parts ---------- */

/** The change from the period before: ▲ 12% (green) or ▼ 5% (red).
 *  For bounce rate, down is good. */
function Change({
  now,
  before,
  downIsGood,
}: {
  now: number;
  before: number;
  downIsGood?: boolean;
}) {
  if (!before && !now) return null;
  if (!before)
    return <span className={`${styles.change} ${styles.up}`}>New</span>;
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0)
    return <span className={`${styles.change} ${styles.flat}`}>Same</span>;
  const good = downIsGood ? pct < 0 : pct > 0;
  return (
    <span
      className={`${styles.change} ${good ? styles.up : styles.down}`}
      title='Compared with the same length of time just before'
    >
      {pct > 0 ? "▲" : "▼"} {Math.abs(pct)}%
    </span>
  );
}

function Info({
  k,
  open,
  onToggle,
}: {
  k: string;
  open: string | null;
  onToggle: (k: string) => void;
}) {
  return (
    <button
      type='button'
      className={`${styles.info} ${open === k ? styles.infoOn : ""}`}
      aria-label={`What ${INSIGHTS[k].title.toLowerCase()} means`}
      aria-expanded={open === k}
      onClick={() => onToggle(k)}
    >
      i
    </button>
  );
}

function Insight({ k }: { k: string }) {
  const it = INSIGHTS[k];
  return (
    <div className={styles.insight}>
      <p>{it.text}</p>
      {it.scale && (
        <div className={styles.scale}>
          {it.scale.map(([text, tone]) => (
            <span key={text} className={`${styles.tag} ${toneClass[tone]}`}>
              {text}
            </span>
          ))}
        </div>
      )}
      <p className={styles.tipText}>
        <strong>Tip:</strong> {it.tip}
      </p>
    </div>
  );
}

/** A card with a list of labels and numbers, each with a bar sized to
 *  the biggest. */
function ListCard({
  k,
  title,
  open,
  onToggle,
  rows,
  label,
  extra,
  empty,
  tabs,
  heads,
}: {
  k: string;
  title: string;
  open: string | null;
  onToggle: (k: string) => void;
  rows: Row[];
  label: (r: Row) => React.ReactNode;
  /** A smaller number after the main one (e.g. bounce rate). */
  extra?: (r: Row) => React.ReactNode;
  empty: string;
  tabs?: React.ReactNode;
  /** Column names: the label, the extra (if any) and the number. */
  heads: string[];
}) {
  const top = Math.max(1, ...rows.map((r) => r.values[0] ?? 0));
  return (
    <Card title={title} action={<Info k={k} open={open} onToggle={onToggle} />}>
      {open === k && <Insight k={k} />}
      {tabs}
      {rows.length === 0 ? (
        <p className={ui.empty}>{empty}</p>
      ) : (
        <ol className={styles.list}>
          <li className={styles.heads} aria-hidden='true'>
            <span className={styles.itemLabel}>{heads[0]}</span>
            {extra && <span className={styles.itemExtra}>{heads[1]}</span>}
            <span className={styles.itemValue}>{heads[heads.length - 1]}</span>
          </li>
          {rows.map((r, i) => (
            <li key={`${r.keys.join("|")}-${i}`} className={styles.item}>
              <span
                className={styles.fill}
                style={{ width: `${((r.values[0] ?? 0) / top) * 100}%` }}
                aria-hidden='true'
              />
              <span className={styles.itemLabel}>{label(r)}</span>
              {extra && <span className={styles.itemExtra}>{extra(r)}</span>}
              <span className={styles.itemValue}>{num(r.values[0] ?? 0)}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/* ---------- The page ---------- */

type Loaded =
  | { state: "loading" }
  | { state: "error"; error: string }
  | { state: "ok"; reply: AnalyticsReply };

const TILES: {
  key: keyof Totals;
  label: string;
  show: (v: number) => string;
  downIsGood?: boolean;
}[] = [
  { key: "visitors", label: "Visitors", show: num },
  { key: "pageviews", label: "Page views", show: num },
  { key: "visits", label: "Visits", show: num },
  {
    key: "bounceRate",
    label: "Bounce rate",
    show: (v) => `${Math.round(v)}%`,
    downIsGood: true,
  },
  { key: "visitDuration", label: "Visit time", show: duration },
  {
    key: "viewsPerVisit",
    label: "Pages per visit",
    show: (v) => (Math.round(v * 10) / 10).toString(),
  },
];

/** The website's traffic, from Plausible: Nier's analytics page in
 *  Adeva's look. Data comes from /api/admin/analytics; each range is
 *  kept once loaded, so switching back is instant. */
export default function Analytics() {
  const [range, setRange] = useState<Range>("30d");
  const [loaded, setLoaded] = useState<Loaded>({ state: "loading" });
  const [open, setOpen] = useState<string | null>(null);
  const [metric, setMetric] = useState<ChartMetric>("visitors");
  const [place, setPlace] = useState<"countries" | "regions" | "cities">(
    "cities",
  );
  const kept = useRef(new Map<Range, AnalyticsReply>());

  const load = useCallback(async (r: Range, fresh = false) => {
    const have = kept.current.get(r);
    if (have && !fresh) {
      setLoaded({ state: "ok", reply: have });
      return;
    }
    setLoaded({ state: "loading" });
    try {
      const res = await fetch(`/api/admin/analytics?range=${r}`, {
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as
        (AnalyticsReply & { error?: string }) | null;
      if (!res.ok || !data) {
        setLoaded({
          state: "error",
          error:
            data?.error ?? "The traffic couldn't be loaded. Please try again.",
        });
        return;
      }
      kept.current.set(r, data);
      setLoaded({ state: "ok", reply: data });
    } catch {
      setLoaded({
        state: "error",
        error:
          "The admin couldn't reach the site. Check your connection and try again.",
      });
    }
  }, []);

  useEffect(() => {
    load(range);
  }, [load, range]);

  const toggle = (k: string) => setOpen((o) => (o === k ? null : k));

  const reply = loaded.state === "ok" ? loaded.reply : null;
  const data: AnalyticsData | null =
    reply && reply.configured ? reply.data : null;
  const live = reply && reply.configured ? reply.live : 0;

  const head = (
    <PageHead
      title='Analytics'
      sub='Who visits your website, where they come from and what they look at.'
    >
      {live > 0 && (
        <span className={styles.live}>
          <span className={styles.liveDot} aria-hidden='true' />
          {live} on the site now
        </span>
      )}
    </PageHead>
  );

  if (reply && !reply.configured) {
    return (
      <div>
        {head}
        <Card title='Not connected yet'>
          <p className={ui.muted}>
            Analytics comes from Plausible, which isn&apos;t connected to the
            admin yet. Site support can set it up.
          </p>
          <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
            For site support: add <code>PLAUSIBLE_API_KEY</code> (a Stats API
            key) and <code>PLAUSIBLE_SITE_ID</code> ({reply.site}) to the
            site&apos;s environment variables, then redeploy.
          </p>
        </Card>
      </div>
    );
  }

  const rangeChips = (
    <div className={`${ui.chips} ${styles.ranges}`}>
      {RANGES.map((r) => (
        <button
          key={r.key}
          type='button'
          className={`${ui.chip} ${range === r.key ? ui.chipOn : ""}`}
          aria-pressed={range === r.key}
          onClick={() => setRange(r.key)}
        >
          {r.label}
        </button>
      ))}
    </div>
  );

  const places = {
    countries: data?.countries ?? [],
    regions: data?.regions ?? [],
    cities: data?.cities ?? [],
  };

  return (
    <div>
      {head}
      {rangeChips}

      {loaded.state === "error" ? (
        <Card>
          <p className={ui.muted} role='alert' style={{ color: "#9b3b2a" }}>
            {loaded.error}
          </p>
          <div className={ui.formFoot}>
            <button
              type='button'
              className={ui.btn}
              onClick={() => load(range, true)}
            >
              Try again
            </button>
          </div>
        </Card>
      ) : (
        <div className={`${ui.stack} ${!data ? styles.loading : ""}`}>
          <div className={styles.tiles}>
            {TILES.map((t) => {
              const v = data?.current[t.key] ?? 0;
              const h = data ? health(t.key, v) : null;
              return (
                <div key={t.key} className={`${ui.tile} ${styles.tile}`}>
                  <div className={styles.tileTop}>
                    <span className={ui.tileLabel}>{t.label}</span>
                    <Info k={t.key} open={open} onToggle={toggle} />
                  </div>
                  <span className={ui.tileValue}>
                    {data ? t.show(v) : <Bone w='7rem' h='3.6rem' />}
                  </span>
                  <div className={styles.tileFoot}>
                    {data && (
                      <Change
                        now={v}
                        before={data.previous[t.key]}
                        downIsGood={t.downIsGood}
                      />
                    )}
                    {h && (
                      <span className={`${styles.tag} ${toneClass[h.tone]}`}>
                        {h.text}
                      </span>
                    )}
                  </div>
                  {open === t.key && <Insight k={t.key} />}
                </div>
              );
            })}
          </div>

          <Card title='Traffic over time'>
            <div className={`${ui.chips} ${styles.tabs}`}>
              {(
                [
                  ["visitors", "Visitors"],
                  ["pageviews", "Page views"],
                  ["visits", "Visits"],
                ] as const
              ).map(([m, text]) => (
                <button
                  key={m}
                  type='button'
                  className={`${ui.chip} ${styles.small} ${metric === m ? ui.chipOn : ""}`}
                  aria-pressed={metric === m}
                  onClick={() => setMetric(m)}
                >
                  {text}
                </button>
              ))}
            </div>
            {!data ? (
              <Bone w='100%' h='26rem' r='1.2rem' />
            ) : data.series.every((p) => !p.visitors && !p.pageviews) ? (
              <p className={ui.empty}>
                No visits in this time yet. Traffic shows here as people visit
                the website.
              </p>
            ) : (
              <TrafficChart
                series={data.series}
                metric={metric}
                months={data.range === "12mo"}
              />
            )}
          </Card>

          {data && (
            <>
              <div className={ui.half}>
                <ListCard
                  k='pages'
                  title='Top pages'
                  open={open}
                  onToggle={toggle}
                  rows={data.pages}
                  heads={["Page", "Bounce rate", "Visitors"]}
                  label={(r) => pageName(r.keys[0])}
                  extra={(r) => (
                    <span
                      className={`${styles.tag} ${toneClass[health("bounceRate", r.values[2])!.tone]}`}
                      title='Bounce rate'
                    >
                      {Math.round(r.values[2])}%
                    </span>
                  )}
                  empty='No page visits yet.'
                />
                <ListCard
                  k='sources'
                  title='Where they come from'
                  open={open}
                  onToggle={toggle}
                  rows={data.sources}
                  heads={["Source", "Visitors"]}
                  label={(r) => r.keys[0] || "Direct / None"}
                  empty='No visits yet.'
                />
              </div>

              <div className={ui.half}>
                <ListCard
                  k='entries'
                  title='Entry pages'
                  open={open}
                  onToggle={toggle}
                  rows={data.entries}
                  heads={["Page", "Visitors"]}
                  label={(r) => pageName(r.keys[0])}
                  empty='No visits yet.'
                />
                <ListCard
                  k='exits'
                  title='Exit pages'
                  open={open}
                  onToggle={toggle}
                  rows={data.exits}
                  heads={["Page", "Visitors"]}
                  label={(r) => pageName(r.keys[0])}
                  empty='No visits yet.'
                />
              </div>

              <div className={ui.half}>
                <ListCard
                  k='locations'
                  title='Locations'
                  open={open}
                  onToggle={toggle}
                  rows={places[place]}
                  heads={[
                    place === "cities"
                      ? "City"
                      : place === "regions"
                        ? "State"
                        : "Country",
                    "Visitors",
                  ]}
                  tabs={
                    <div className={`${ui.chips} ${styles.tabs}`}>
                      {(
                        [
                          ["cities", "Cities"],
                          ["regions", "States"],
                          ["countries", "Countries"],
                        ] as const
                      ).map(([p, text]) => (
                        <button
                          key={p}
                          type='button'
                          className={`${ui.chip} ${styles.small} ${place === p ? ui.chipOn : ""}`}
                          aria-pressed={place === p}
                          onClick={() => setPlace(p)}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  }
                  label={(r) =>
                    place === "countries" ? (
                      <>
                        {flag(r.keys[1])} {r.keys[0] || "Unknown"}
                      </>
                    ) : place === "regions" ? (
                      <>
                        {flag(r.keys[1])} {r.keys[0] || "Unknown"}
                      </>
                    ) : (
                      <>
                        {r.keys[0] || "Unknown"}
                        {r.keys[1] && (
                          <small className={styles.sub}>{r.keys[1]}</small>
                        )}
                      </>
                    )
                  }
                  empty='No visits yet.'
                />
                <ListCard
                  k='devices'
                  title='Devices'
                  open={open}
                  onToggle={toggle}
                  rows={data.devices}
                  heads={["Device", "Share", "Visitors"]}
                  label={(r) => r.keys[0] || "Unknown"}
                  extra={(r) => (
                    <span className={styles.pct}>
                      {Math.round(r.values[1])}%
                    </span>
                  )}
                  empty='No visits yet.'
                />
              </div>

              <div className={ui.half}>
                <ListCard
                  k='goals'
                  title='Bookings from the website'
                  open={open}
                  onToggle={toggle}
                  rows={data.goals}
                  heads={["Goal", "Times"]}
                  label={(r) => r.keys[0]}
                  empty={`None yet. Bookings show here once the "${GOALS.bookingPaid}" goal is set up in Plausible.`}
                />
                <ListCard
                  k='browsers'
                  title='Browsers'
                  open={open}
                  onToggle={toggle}
                  rows={data.browsers}
                  heads={["Browser", "Share", "Visitors"]}
                  label={(r) => r.keys[0] || "Unknown"}
                  extra={(r) => (
                    <span className={styles.pct}>
                      {Math.round(r.values[1])}%
                    </span>
                  )}
                  empty='No visits yet.'
                />
              </div>

              {/* <p className={`${ui.muted} ${styles.foot}`}>
                From Plausible, for {reply?.site}. Numbers can be up to 5
                minutes behind. Your own visits to the admin aren&apos;t
                counted.
              </p> */}
            </>
          )}
        </div>
      )}
    </div>
  );
}
