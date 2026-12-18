"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { initials } from "@/lib/admin/data";
import type { HistoryArea, HistoryPage } from "@/lib/historyShared";
import { useAdmin } from "../store";
import { when } from "../Today/NewSince";
import { Card } from "../ui";
import ui from "../ui.module.css";
import styles from "./History.module.css";

/** The History card on a booking, client or event: the latest changes
 *  made to it in the admin, and who made them. Owner's login only.
 *  `stamp` changes whenever the thing does, so the card catches up. */
export default function ItemHistory({
  area,
  id,
  stamp,
  order,
}: {
  area: HistoryArea;
  id: string;
  stamp?: string;
  order?: 1 | 2 | 3 | 4 | 5 | 6;
}) {
  const { canSeeHealth: owner, now, user } = useAdmin();
  const [page, setPage] = useState<HistoryPage | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!owner) return;
    let live = true;
    const q = new URLSearchParams({ area, id, limit: "6" });
    fetch(`/api/admin/history?${q}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: HistoryPage) => {
        if (live) {
          setPage(d);
          setFailed(false);
        }
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [owner, area, id, stamp]);

  if (!owner) return null;

  return (
    <Card title='History' order={order}>
      {failed ? (
        <p className={ui.muted}>The history couldn&apos;t load just now.</p>
      ) : !page ? (
        <p className={ui.muted}>Loading…</p>
      ) : page.entries.length === 0 ? (
        <p className={ui.muted}>No changes made in the admin yet.</p>
      ) : (
        <ul className={styles.list}>
          {page.entries.map((e) => (
            <li key={e.id} className={styles.row}>
              <span
                className={`${styles.avatar} ${e.who !== user.name ? styles.avatarAlt : ""}`}
                aria-hidden='true'
              >
                {initials(e.who)}
              </span>
              <span className={styles.text}>
                <span className={styles.action}>{e.action}</span>
                <span className={styles.meta}>
                  {e.who} · {when(e.at, now)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className={styles.cardFoot}>
        <Link href='/admin/history' className={ui.link}>
          See all changes
        </Link>
      </p>
    </Card>
  );
}
