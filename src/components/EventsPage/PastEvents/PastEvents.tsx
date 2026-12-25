"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import { eventPath, type ListedEvent } from "@/lib/events";
import styles from "./PastEvents.module.css";

/** How many show before "Show more". */
const FIRST = 6;

/** "December 6, 2026": a past event needs its year. */
const fullDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    timeZone: "America/Phoenix",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

/** Events page, under the upcoming ones: events that have ended, the
 *  latest first. Smaller and quieter than the upcoming cards, with a
 *  "Past event" tag and nothing to book, so no one takes one for an event
 *  they can still join. Each links to its own page, which stays up and
 *  says the event has ended. */
export default function PastEvents({ events }: { events: ListedEvent[] }) {
  const [all, setAll] = useState(false);
  if (events.length === 0) return null;
  const shown = all ? events : events.slice(0, FIRST);

  return (
    <section className={styles.section} aria-labelledby='past-events-heading'>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <SectionHeading text='Looking back' />
            <h2 id='past-events-heading' className={`h5 ${styles.heading}`}>
              Past events
            </h2>
          </header>

          <ul className={styles.cards}>
            {shown.map((e) => (
              <li key={e.id}>
                <Link href={eventPath(e)} className={styles.card}>
                  <span className={styles.media}>
                    <Image
                      src={e.photos[0].src}
                      alt=''
                      fill
                      sizes='(max-width: 568px) 100vw, (max-width: 968px) 50vw, 380px'
                      className={styles.image}
                    />
                    <span className={styles.badge}>Past event</span>
                  </span>
                  <span className={styles.name}>{e.title}</span>
                  <span className={styles.meta}>
                    {fullDate(e.start)} · {e.venue}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {!all && events.length > FIRST && (
            <div className={styles.more}>
              <button
                type='button'
                className={styles.moreButton}
                onClick={() => setAll(true)}
              >
                Show more past events
              </button>
            </div>
          )}
        </div>
      </LayoutWrapper>
    </section>
  );
}
