"use client";

import Link from "next/link";
import { useState } from "react";
import { atMs, byWhen, endOf, sessionShort } from "@/lib/admin/data";
import { formatDay } from "@/lib/bookingTimes";
import { IconPlus, IconSearch } from "../icons";
import { useAdmin } from "../store";
import { BookingRow, Card, PageHead } from "../ui";
import ui from "../ui.module.css";

type Tab = "upcoming" | "past" | "cancelled" | "all";

export default function BookingsList() {
  const { bookings, client, now } = useAdmin();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [q, setQ] = useState("");

  const isPast = (b: (typeof bookings)[number]) =>
    atMs(b.day, endOf(b)) < now || b.status !== "confirmed";

  const sets: Record<Tab, typeof bookings> = {
    upcoming: bookings.filter((b) => b.status === "confirmed" && !isPast(b)),
    past: bookings.filter((b) => b.status !== "cancelled" && isPast(b)),
    cancelled: bookings.filter((b) => b.status === "cancelled"),
    all: bookings,
  };

  const needle = q.trim().toLowerCase();
  const shown = sets[tab]
    .filter((b) => {
      if (!needle) return true;
      const cl = client(b.clientId);
      return `${cl?.name} ${cl?.child?.name ?? ""} ${sessionShort(b.sessionId)}`
        .toLowerCase()
        .includes(needle);
    })
    .sort(byWhen);
  // Upcoming reads soonest first; everything else newest first.
  if (tab !== "upcoming") shown.reverse();
  const days = [...new Set(shown.map((b) => b.day))];

  const TABS: { key: Tab; label: string }[] = [
    { key: "upcoming", label: "Upcoming" },
    { key: "past", label: "Past" },
    { key: "cancelled", label: "Cancelled" },
    { key: "all", label: "All" },
  ];

  return (
    <div>
      <PageHead title='Bookings' sub='Every session, with what it needs.'>
        <Link href='/admin/bookings/new' className={ui.btn}>
          <IconPlus /> Add booking
        </Link>
      </PageHead>

      <div className={ui.bar}>
        <div className={ui.chips}>
          {TABS.map((t) => (
            <button
              key={t.key}
              type='button'
              className={`${ui.chip} ${tab === t.key ? ui.chipOn : ""}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
              <small>{sets[t.key].length}</small>
            </button>
          ))}
        </div>
        <label className={ui.search}>
          <IconSearch />
          <input
            type='search'
            placeholder='Search by client or session'
            aria-label='Search bookings'
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </div>

      <Card>
        {days.length === 0 ? (
          <p className={ui.empty}>No bookings match.</p>
        ) : (
          days.map((day) => {
            const list = shown
              .filter((b) => b.day === day)
              .sort((a, z) => a.start - z.start);
            return (
              <div key={day} className={ui.dayGroup}>
                <p className={ui.dayHead}>
                  <b>{formatDay(day, true)}</b>
                  {list.length} session{list.length === 1 ? "" : "s"}
                </p>
                <div className={ui.rows}>
                  {list.map((b) => (
                    <BookingRow key={b.id} b={b} />
                  ))}
                </div>
              </div>
            );
          })
        )}
      </Card>
    </div>
  );
}
