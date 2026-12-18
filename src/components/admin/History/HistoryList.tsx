"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { initials } from "@/lib/admin/data";
import {
  HISTORY_AREAS,
  type HistoryArea,
  type HistoryEntry,
  type HistoryPage,
} from "@/lib/historyShared";
import { useAdmin } from "../store";
import { Card, Locked, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./History.module.css";

const AZ = "America/Phoenix";
const dayOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: AZ });
const AREA_NAME = Object.fromEntries(
  HISTORY_AREAS.map((a) => [a.key, a.label]),
) as Record<HistoryArea, string>;

/** "Today", "Yesterday" or "Fri, Dec 18". */
function dayHeading(iso: string, now: number) {
  const d = new Date(iso);
  const day = dayOf(d);
  if (day === dayOf(new Date(now))) return "Today";
  if (day === dayOf(new Date(now - 86_400_000))) return "Yesterday";
  return d.toLocaleDateString("en-US", {
    timeZone: AZ,
    weekday: "short",
    month: "short",
    day: "numeric",
    year:
      d.getFullYear() === new Date(now).getFullYear() ? undefined : "numeric",
  });
}

const timeOf = (iso: string) =>
  new Date(iso)
    .toLocaleTimeString("en-US", {
      timeZone: AZ,
      hour: "numeric",
      minute: "2-digit",
    })
    .toLowerCase();

/** Change history: who changed what in the admin, newest first, by day.
 *  Filter by person and by part of the admin. */
export default function HistoryList() {
  const { canSeeHealth: owner, now, user } = useAdmin();
  const [who, setWho] = useState("");
  const [area, setArea] = useState<HistoryArea | "">("");
  const [entries, setEntries] = useState<HistoryEntry[] | null>(null);
  const [people, setPeople] = useState<HistoryPage["people"]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  /** One page: the newest, or the ones after `before`. Null if it
   *  couldn't load. */
  const fetchPage = async (before?: string) => {
    const q = new URLSearchParams();
    if (who) q.set("who", who);
    if (area) q.set("area", area);
    if (before) q.set("before", before);
    const res = await fetch(`/api/admin/history?${q}`, {
      cache: "no-store",
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as HistoryPage | null;
    return res?.ok && data ? data : null;
  };

  const show = (data: HistoryPage | null, adding: boolean) => {
    setLoading(false);
    if (!data) {
      setFailed(true);
      return;
    }
    setFailed(false);
    setEntries((prev) =>
      adding ? [...(prev ?? []), ...data.entries] : data.entries,
    );
    setPeople(data.people);
    setMore(data.more);
  };

  const showMore = () => {
    const last = entries?.[entries.length - 1];
    if (!last) return;
    setLoading(true);
    fetchPage(`${last.at}|${last.id}`).then((d) => show(d, true));
  };

  useEffect(() => {
    if (!owner) return;
    let live = true;
    fetchPage().then((d) => live && show(d, false));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, who, area]);

  if (!owner) {
    return (
      <div>
        <PageHead title='Change history' />
        <Card>
          <Locked what='Change history' />
        </Card>
      </div>
    );
  }

  // Grouped by day, in order.
  const days: { day: string; list: HistoryEntry[] }[] = [];
  for (const e of entries ?? []) {
    const day = dayHeading(e.at, now);
    const last = days[days.length - 1];
    if (last?.day === day) last.list.push(e);
    else days.push({ day, list: [e] });
  }

  return (
    <div>
      <PageHead
        title='Change history'
        sub='Who changed what in the admin, newest first. Kept for two years.'
      />

      <Card>
        <div className={styles.filters}>
          {people.length > 1 && (
            <div className={ui.chips} role='group' aria-label='Who'>
              <button
                type='button'
                className={`${ui.chip} ${who === "" ? ui.chipOn : ""}`}
                onClick={() => setWho("")}
              >
                Everyone
              </button>
              {people.map((p) => (
                <button
                  key={p.id}
                  type='button'
                  className={`${ui.chip} ${who === p.id ? ui.chipOn : ""}`}
                  onClick={() => setWho(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}
          <div className={ui.chips} role='group' aria-label='What'>
            <button
              type='button'
              className={`${ui.chip} ${area === "" ? ui.chipOn : ""}`}
              onClick={() => setArea("")}
            >
              Everything
            </button>
            {HISTORY_AREAS.map((a) => (
              <button
                key={a.key}
                type='button'
                className={`${ui.chip} ${area === a.key ? ui.chipOn : ""}`}
                onClick={() => setArea(a.key)}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        {failed && !entries ? (
          <p className={ui.empty}>
            The history couldn&apos;t load just now. Please try again.
          </p>
        ) : !entries ? (
          <p className={ui.muted}>Loading…</p>
        ) : entries.length === 0 ? (
          <p className={ui.empty}>
            {who || area
              ? "No changes like that yet."
              : "No changes made in the admin yet."}
          </p>
        ) : (
          days.map((d) => (
            <section key={d.day}>
              <h2 className={styles.day}>{d.day}</h2>
              <ul className={styles.list}>
                {d.list.map((e) => (
                  <li key={e.id} className={styles.row}>
                    <span
                      className={`${styles.avatar} ${e.who !== user.name ? styles.avatarAlt : ""}`}
                      aria-hidden='true'
                    >
                      {initials(e.who)}
                    </span>
                    <span className={styles.text}>
                      <span className={styles.action}>{e.action}</span>
                      <span className={styles.label}>
                        {e.href ? (
                          <Link href={e.href}>{e.label}</Link>
                        ) : (
                          e.label
                        )}
                      </span>
                      <span className={styles.meta}>
                        {e.who} · {timeOf(e.at)} · {AREA_NAME[e.area]}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}

        {more && (
          <div className={styles.more}>
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
              disabled={loading}
              onClick={showMore}
            >
              {loading ? "Loading…" : "Show more"}
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
