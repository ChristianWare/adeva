"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { AdminEvent } from "@/lib/admin/data";
import type { Attendee } from "@/lib/ticketOrders";
import { shortDate } from "@/lib/admin/data";
import { eventPath } from "@/lib/events";
import DataTable, { type Column } from "../DataTable/DataTable";
import tbl from "../DataTable/DataTable.module.css";
import { IconExternal, IconPlus } from "../icons";
import { useAdmin } from "../store";
import { PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Events.module.css";

const MODE: Record<AdminEvent["mode"], string> = {
  link: "Links to the host",
  text: "People text you",
  tickets: "Sells tickets here",
};

/** Who's coming to an event, as a sortable table. */
const ATTENDEE_COLUMNS: Column<Attendee>[] = [
  {
    key: "name",
    label: "Name",
    width: "minmax(0, 1.2fr)",
    phoneOrder: 1,
    sort: (a) => a.name.toLowerCase(),
    cell: (a) => a.name,
  },
  {
    key: "contact",
    label: "Contact",
    width: "minmax(0, 1.5fr)",
    phone: "main",
    phoneOrder: 3,
    sort: (a) => a.email,
    cell: (a) => (
      <span className={tbl.two}>
        {a.email}
        <small>{a.phone}</small>
      </span>
    ),
  },
  {
    key: "spots",
    label: "Spots",
    width: "5rem",
    align: "right",
    phoneLabel: true,
    phoneOrder: 4,
    sort: (a) => a.quantity,
    firstDir: "desc",
    cell: (a) => a.quantity,
  },
  {
    key: "paid",
    label: "Paid",
    width: "8rem",
    phoneOrder: 2,
    phoneEnd: true,
    sort: (a) => a.paid,
    cell: (a) => (
      <span className={`${ui.pill} ${ui.completed}`}>
        {a.paid === "Free" ? "Free" : a.paid}
        {a.testMode ? " · test" : ""}
      </span>
    ),
  },
  {
    key: "on",
    label: "Signed up",
    width: "7rem",
    phoneLabel: true,
    phoneOrder: 5,
    phoneEnd: true,
    sort: (a) => a.on,
    cell: (a) => shortDate(a.on),
  },
];

export default function EventsList() {
  const admin = useAdmin();
  const { events, clients, now, loadError } = admin;
  const [open, setOpen] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  // Real attendee lists, loaded when opened.
  const [people, setPeople] = useState<Record<string, Attendee[] | "error">>(
    {},
  );

  const toggleAttendees = async (e: AdminEvent) => {
    if (open === e.id) {
      setOpen(null);
      return;
    }
    setOpen(e.id);
    if (!e.saved) return;
    const res = await fetch(
      `/api/admin/events/${encodeURIComponent(e.id)}/attendees`,
      { cache: "no-store" },
    ).catch(() => null);
    const data = (await res?.json().catch(() => null)) as {
      attendees?: Attendee[];
    } | null;
    setPeople((p) => ({ ...p, [e.id]: data?.attendees ?? "error" }));
  };

  const isUpcoming = (e: AdminEvent) => new Date(e.end).getTime() > now;
  // Like the Events page: samples show only while there's nothing real.
  const anyReal = events.some((e) => !e.sample && !e.draft && isUpcoming(e));
  const shown = events
    .filter((e) => !(e.sample && anyReal))
    .sort((a, z) => +new Date(a.start) - +new Date(z.start));
  const upcoming = shown.filter(isUpcoming);
  const past = shown.filter((e) => !isUpcoming(e));

  const act = async (id: string, run: () => Promise<void>) => {
    setBusy(id);
    await run();
    setBusy(null);
    setConfirming(null);
  };

  return (
    <div>
      <PageHead
        title='Events'
        sub='Classes, workshops and trainings on the Events page.'
      >
        <Link href='/admin/events/new' className={ui.btn}>
          <IconPlus /> Add event
        </Link>
      </PageHead>

      <div className={styles.list}>
        {loadError && <p className={ui.empty}>{loadError}</p>}
        {upcoming.length === 0 && (
          <p className={ui.empty}>No upcoming events. Add the next one.</p>
        )}
        {upcoming.map((e) => {
          const left = (e.spots ?? 0) - (e.sold ?? 0);
          return (
            <article key={e.id} className={styles.event}>
              <div className={styles.photo}>
                {e.photos[0] && (
                  <Image
                    src={e.photos[0].src}
                    alt=''
                    fill
                    sizes='(max-width: 768px) 100vw, 220px'
                  />
                )}
              </div>
              <div className={styles.body}>
                <div className={styles.tags}>
                  <span className={ui.pill}>{e.kindName}</span>
                  <span className={`${ui.pill} ${ui.confirmed}`}>
                    {MODE[e.mode]}
                  </span>
                  {e.draft && (
                    <span className={`${ui.pill} ${ui.warn}`}>Draft</span>
                  )}
                  {e.sample && (
                    <span className={`${ui.pill} ${ui.noshow}`}>Sample</span>
                  )}
                </div>
                <h2 className={ui.cardTitle}>{e.title}</h2>
                <p className={ui.muted}>
                  {e.longDate} · {e.time}
                  <br />
                  {e.venue}
                  {e.price ? ` · ${e.price}` : ""}
                </p>

                {e.mode === "tickets" ? (
                  <div className={styles.spots}>
                    <div className={styles.spotsTop}>
                      <span className={ui.strong}>
                        {e.sold} of {e.spots} signed up
                      </span>
                      <span>{left} spots left</span>
                    </div>
                    <div className={styles.track} aria-hidden='true'>
                      <i
                        style={{
                          width: `${((e.sold ?? 0) / (e.spots || 1)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : e.mode === "link" ? (
                  <p className={styles.host}>
                    {e.ticketNote ?? "Tickets are sold on the host's page."}{" "}
                    Sign-ups aren&apos;t counted here.
                  </p>
                ) : (
                  <p className={styles.host}>
                    People text you at your business number to save a spot.
                  </p>
                )}

                <div className={ui.btnRow}>
                  {!e.draft && (
                    <Link
                      href={eventPath(e)}
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                    >
                      <IconExternal /> View page
                    </Link>
                  )}
                  {e.saved && (
                    <>
                      <Link
                        href={`/admin/events/${encodeURIComponent(e.id)}`}
                        className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                      >
                        Change
                      </Link>
                      <button
                        type='button'
                        className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                        disabled={busy === e.id}
                        onClick={() =>
                          act(e.id, () => admin.publishEvent(e.id, Boolean(e.draft)))
                        }
                      >
                        {e.draft ? "Publish" : "Take off the site"}
                      </button>
                      {confirming === e.id ? (
                        <>
                          <button
                            type='button'
                            className={`${ui.btn} ${ui.small}`}
                            disabled={busy === e.id}
                            onClick={() => act(e.id, () => admin.deleteEvent(e.id))}
                          >
                            Yes, delete it
                          </button>
                          <button
                            type='button'
                            className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                            onClick={() => setConfirming(null)}
                          >
                            Keep it
                          </button>
                        </>
                      ) : (
                        <button
                          type='button'
                          className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                          onClick={() => setConfirming(e.id)}
                        >
                          Delete
                        </button>
                      )}
                    </>
                  )}
                  {e.mode === "tickets" && (e.sold ?? 0) > 0 && (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                      aria-expanded={open === e.id}
                      onClick={() => toggleAttendees(e)}
                    >
                      {open === e.id ? "Hide attendees" : "See attendees"}
                    </button>
                  )}
                </div>

                {open === e.id && e.saved && (
                  <div className={styles.attendeeTable}>
                    {people[e.id] === undefined && (
                      <p className={ui.muted}>Loading…</p>
                    )}
                    {people[e.id] === "error" && (
                      <p className={ui.muted}>
                        Couldn&apos;t load the list. Try again.
                      </p>
                    )}
                    {Array.isArray(people[e.id]) && (
                      <DataTable
                        label={`Who's coming to ${e.title}`}
                        rows={people[e.id] as Attendee[]}
                        columns={ATTENDEE_COLUMNS}
                        rowKey={(a) => a.id}
                        sort={{ key: "on", dir: "asc" }}
                        empty='Nobody has signed up yet.'
                        noun={["sign-up", "sign-ups"]}
                      />
                    )}
                  </div>
                )}

                {open === e.id && !e.saved && (
                  <ol className={styles.attendees}>
                    {clients.slice(0, e.sold).map((c) => (
                      <li key={c.id}>
                        <span>{c.name}</span>
                        <span>{c.email}</span>
                        <span className={`${ui.pill} ${ui.completed}`}>
                          Paid
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </article>
          );
        })}

        {past.length > 0 && (
          <p className={ui.muted}>
            {past.length} past event{past.length === 1 ? "" : "s"} kept for your
            records.
          </p>
        )}
      </div>
    </div>
  );
}
