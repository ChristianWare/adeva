"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { eventPath } from "@/lib/events";
import { IconExternal, IconPlus } from "../icons";
import { useAdmin } from "../store";
import { PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Events.module.css";

export default function EventsList() {
  const { events, clients, now } = useAdmin();
  const [open, setOpen] = useState<string | null>(null);

  const upcoming = events.filter((e) => new Date(e.end).getTime() > now);
  const past = events.filter((e) => new Date(e.end).getTime() <= now);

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
                    {e.mode === "link"
                      ? "Links to the host"
                      : "Sells tickets here"}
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
                ) : (
                  <p className={styles.host}>
                    {e.ticketNote ?? "Tickets are sold on the host's page."}{" "}
                    Sign-ups aren&apos;t counted here.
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
                  {e.mode === "tickets" && (e.sold ?? 0) > 0 && (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                      aria-expanded={open === e.id}
                      onClick={() => setOpen(open === e.id ? null : e.id)}
                    >
                      {open === e.id ? "Hide attendees" : "See attendees"}
                    </button>
                  )}
                </div>

                {open === e.id && (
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
