"use client";

import Link from "next/link";
import { useState } from "react";
import { byWhen, isOff, offDayOf, spanText } from "@/lib/admin/data";
import { dayKey, formatDay, weekday } from "@/lib/bookingTimes";
import { blocksOn, hoursText, timesOn } from "@/lib/hours";
import { IconChevron, IconPlus } from "../icons";
import { useAdmin } from "../store";
import { BookingRow, Card, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./AdminCalendar.module.css";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function AdminCalendar() {
  const { bookings, timeOff, hours, today, addTimeOff, removeTimeOff } =
    useAdmin();
  const [ym, setYm] = useState(() => {
    const [y, m] = today.split("-").map(Number);
    return { y, m: m - 1 };
  });
  const [picked, setPicked] = useState(today);

  const live = bookings.filter((b) => b.status !== "cancelled");
  const first = dayKey(ym.y, ym.m, 1);
  const lead = weekday(first);
  const count = new Date(Date.UTC(ym.y, ym.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length: count }, (_, i) => dayKey(ym.y, ym.m, i + 1)),
  ];
  const title = new Date(Date.UTC(ym.y, ym.m, 15)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const step = (by: number) =>
    setYm(({ y, m }) => {
      const n = m + by;
      return { y: y + Math.floor(n / 12), m: ((n % 12) + 12) % 12 };
    });

  const list = live.filter((b) => b.day === picked).sort(byWhen);
  const off = offDayOf(picked, timeOff);
  const blocks = blocksOn(picked, timeOff);
  const openDay = Boolean(timesOn(hours, weekday(picked)));

  return (
    <div>
      <PageHead
        title='Calendar'
        sub={`Open ${hoursText(hours)}.`}
      >
        <Link href='/admin/bookings/new' className={ui.btn}>
          <IconPlus /> Add booking
        </Link>
      </PageHead>

      <div className={ui.cols}>
        <Card>
          <div className={styles.monthHead}>
            <h2 className={ui.cardTitle}>{title}</h2>
            <div className={styles.arrows}>
              <button
                type='button'
                className={styles.arrow}
                aria-label='Previous month'
                onClick={() => step(-1)}
              >
                <IconChevron style={{ transform: "rotate(180deg)" }} />
              </button>
              <button
                type='button'
                className={styles.arrow}
                aria-label='Next month'
                onClick={() => step(1)}
              >
                <IconChevron />
              </button>
            </div>
          </div>

          <div className={styles.grid}>
            {DOW.map((d) => (
              <span key={d} className={styles.dow}>
                {d}
              </span>
            ))}
            {cells.map((day, i) => {
              if (!day) return <span key={`x${i}`} />;
              const n = live.filter((b) => b.day === day).length;
              const closed = !hours.days.includes(weekday(day));
              const blocked = isOff(day, timeOff);
              const partOff = !blocked && blocksOn(day, timeOff).length > 0;
              return (
                <button
                  key={day}
                  type='button'
                  className={[
                    styles.day,
                    closed ? styles.closed : "",
                    blocked ? styles.blocked : "",
                    partOff ? styles.partOff : "",
                    day === today ? styles.today : "",
                    day === picked ? styles.picked : "",
                  ].join(" ")}
                  aria-pressed={day === picked}
                  aria-label={`${formatDay(day, true)}${n ? `, ${n} sessions` : ""}${blocked ? ", time off" : partOff ? ", time off part of the day" : ""}`}
                  onClick={() => setPicked(day)}
                >
                  <span className={styles.num}>{Number(day.slice(8))}</span>
                  {blocked ? (
                    <span className={styles.offTag}>Off</span>
                  ) : n > 0 ? (
                    <span className={styles.n}>{n}</span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <p className={styles.key}>
            <span>
              <b className={styles.n}>3</b> Sessions booked
            </span>
            <span>
              <i className={styles.keyOpen} /> Open day
            </span>
            <span>
              <i className={styles.keyClosed} /> Closed
            </span>
            <span>
              <i className={styles.keyOff} /> Time off
            </span>
            <span>
              <i className={styles.keyPart} /> Part of the day off
            </span>
          </p>
        </Card>

        <Card
          title={formatDay(picked, true)}
          action={
            off ? (
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                onClick={() => removeTimeOff(off.id)}
              >
                Remove time off
              </button>
            ) : openDay ? (
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                onClick={() =>
                  addTimeOff({ from: picked, to: picked, label: "Day off" })
                }
              >
                Block this day
              </button>
            ) : undefined
          }
        >
          {!off &&
            blocks.map((t) => (
              <p
                key={t.id}
                className={ui.locked}
                style={{ marginBottom: "1.2rem" }}
              >
                <span>
                  <b className={ui.strong} style={{ fontSize: "inherit" }}>
                    Time off {spanText(t.start, t.end)}: {t.label}.
                  </b>{" "}
                  Clients can&apos;t book then.{" "}
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                    onClick={() => removeTimeOff(t.id)}
                  >
                    Remove
                  </button>
                </span>
              </p>
            ))}
          {off && (
            <p className={ui.locked} style={{ marginBottom: "1.6rem" }}>
              <span>
                <b className={ui.strong} style={{ fontSize: "inherit" }}>
                  Time off: {off.label}.
                </b>{" "}
                Clients can&apos;t book this day.
              </span>
            </p>
          )}
          {list.length > 0 ? (
            <div className={ui.rows}>
              {list.map((b) => (
                <BookingRow key={b.id} b={b} />
              ))}
            </div>
          ) : (
            !off && (
              <p className={ui.empty}>
                {openDay
                  ? "Nothing booked yet."
                  : "The studio is closed this day."}
              </p>
            )
          )}
          {!off && (
            <p className={ui.muted} style={{ marginTop: "1.6rem" }}>
              Need part of this day for something else?{" "}
              <Link href='/admin/hours' className={ui.link}>
                Block some hours
              </Link>
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
