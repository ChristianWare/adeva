"use client";

import { useEffect, useRef, useState } from "react";
import type { Point } from "@/lib/analytics";
import styles from "./Analytics.module.css";

export type ChartMetric = "visitors" | "pageviews" | "visits";

const HEIGHT = 260;
const PAD = { top: 14, right: 12, bottom: 30, left: 44 };

const num = (n: number) => n.toLocaleString("en-US");

/** An hour ("2pm") or a day ("Dec 18"); `long` adds the day to hours
 *  and the weekday to days. (Months are labelled by the chart.) */
export function pointLabel(date: string, long = false) {
  const hour = date.match(/^\d{4}-\d{2}-\d{2}[ T](\d{2}):/);
  if (hour) {
    const h = Number(hour[1]);
    const t = `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`;
    if (!long) return t;
    const d = new Date(`${date.slice(0, 10)}T12:00:00`);
    return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${t}`;
  }
  const d = new Date(`${date.slice(0, 10)}T12:00:00`);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(long ? { weekday: "short" } : {}),
  });
}

/** A smooth line through the points (monotone, so it never overshoots). */
function smooth(pts: [number, number][]) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

/** Round numbers for the left axis. */
function ticks(max: number) {
  if (max <= 4) return [0, 1, 2, 3, 4].filter((t) => t <= Math.max(max, 4));
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw)!;
  return [0, 1, 2, 3, 4].map((i) => i * step);
}

/** Traffic over time, for one of visitors, page views or visits. Hover (or
 *  tap) shows a point's numbers. */
export default function TrafficChart({
  series,
  metric,
  months,
}: {
  series: Point[];
  metric: ChartMetric;
  /** The points are months (12 months). */
  months: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const label = (date: string, long = false) =>
    months
      ? new Date(`${date.slice(0, 7)}-15T12:00:00`).toLocaleDateString(
          "en-US",
          long ? { month: "long", year: "numeric" } : { month: "short" },
        )
      : pointLabel(date, long);

  const values = series.map((p) => p[metric]);
  const axis = ticks(Math.max(0, ...values));
  const top = axis[axis.length - 1] || 1;
  const w = Math.max(width - PAD.left - PAD.right, 1);
  const h = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) =>
    PAD.left + (series.length > 1 ? (i / (series.length - 1)) * w : w / 2);
  const y = (v: number) => PAD.top + h - (v / top) * h;
  const pts = values.map((v, i) => [x(i), y(v)] as [number, number]);
  const line = smooth(pts);
  const area = pts.length
    ? `${line} L${pts[pts.length - 1][0]},${PAD.top + h} L${pts[0][0]},${PAD.top + h} Z`
    : "";

  // As many labels along the bottom as fit (about one per 90px), evenly
  // spaced, always the first and last.
  const fit = Math.max(2, Math.min(7, Math.floor(w / 90)));
  const step = Math.max(1, Math.ceil((series.length - 1) / (fit - 1)));
  const shown: number[] = [];
  for (let i = 0; i < series.length; i += step) shown.push(i);
  const end = series.length - 1;
  if (end > 0 && shown[shown.length - 1] !== end) {
    // Too close to the last one: swap it for the last.
    if (end - shown[shown.length - 1] < step * 0.6) shown.pop();
    shown.push(end);
  }

  const onMove = (clientX: number) => {
    const box = wrap.current?.getBoundingClientRect();
    if (!box || !series.length) return;
    const rel = clientX - box.left - PAD.left;
    const i = Math.round((rel / w) * (series.length - 1));
    setHover(Math.min(series.length - 1, Math.max(0, i)));
  };

  const p = hover !== null ? series[hover] : null;

  return (
    <div
      ref={wrap}
      className={styles.chart}
      // The drawing's own height (rem shrinks on small screens).
      style={{ height: HEIGHT }}
      onMouseMove={(e) => onMove(e.clientX)}
      onMouseLeave={() => setHover(null)}
      onTouchStart={(e) => onMove(e.touches[0].clientX)}
      onTouchMove={(e) => onMove(e.touches[0].clientX)}
    >
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role='img'
          aria-label={`${metric} over time`}
        >
          <defs>
            <linearGradient id='trafficFill' x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stopColor='#24442f' stopOpacity='0.22' />
              <stop offset='100%' stopColor='#24442f' stopOpacity='0.02' />
            </linearGradient>
          </defs>
          {axis.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={PAD.left + w}
                y1={y(t)}
                y2={y(t)}
                className={styles.grid}
              />
              <text
                x={PAD.left - 10}
                y={y(t)}
                className={styles.axis}
                textAnchor='end'
                dominantBaseline='middle'
              >
                {num(t)}
              </text>
            </g>
          ))}
          {shown.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={HEIGHT - 8}
              className={styles.axis}
              textAnchor={
                i === 0 ? "start" : i === series.length - 1 ? "end" : "middle"
              }
            >
              {label(series[i].date)}
            </text>
          ))}
          <path d={area} fill='url(#trafficFill)' />
          <path d={line} className={styles.line} />
          {hover !== null && (
            <g>
              <line
                x1={x(hover)}
                x2={x(hover)}
                y1={PAD.top}
                y2={PAD.top + h}
                className={styles.cursor}
              />
              <circle
                cx={x(hover)}
                cy={y(values[hover])}
                r={5}
                className={styles.dot}
              />
            </g>
          )}
        </svg>
      )}
      {p && hover !== null && (
        <div
          className={styles.tip}
          style={{
            left: Math.min(Math.max(x(hover), 90), Math.max(width - 90, 90)),
          }}
        >
          <strong>{label(p.date, true)}</strong>
          <span>
            Visitors <b>{num(p.visitors)}</b>
          </span>
          <span>
            Page views <b>{num(p.pageviews)}</b>
          </span>
          <span>
            Visits <b>{num(p.visits)}</b>
          </span>
        </div>
      )}
    </div>
  );
}
