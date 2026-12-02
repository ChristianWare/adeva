"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import Calendar from "@/components/shared/icons/Calendar/Calendar";
import Clock from "@/components/shared/icons/Clock/Clock";
import Location from "@/components/shared/icons/Location/Location";
import { CONTACT } from "@/lib/contact";
import { EVENT_KINDS, type EventKind, type SiteEvent } from "@/lib/events";
// The event cards use the "More services" card styles from the service
// pages, so the two always match.
import card from "@/components/ServicePage/Related/Related.module.css";
import styles from "./EventsBrowser.module.css";

/** An upcoming event with its date and time already written out. */
export type ListedEvent = SiteEvent & {
  date: string;
  time: string;
  kindName: string;
};

type Filter = "all" | EventKind;

const INSTAGRAM =
  CONTACT.social.find((s) => s.key === "instagram")?.href ?? "/";

/** Filters, then the next event large, then the rest as cards. */
export default function EventsBrowser({ events }: { events: ListedEvent[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown =
    filter === "all" ? events : events.filter((e) => e.kind === filter);
  const [featured, ...rest] = shown;

  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: "All events" },
    ...EVENT_KINDS,
  ];

  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          {/* Filters and the next event stay 1200px wide. */}
          <div className={styles.lead}>
            <div
              className={styles.filters}
              role='group'
              aria-label='Filter events'
            >
              {filters.map((f) => (
                <button
                  key={f.key}
                  type='button'
                  className={`${styles.filter} ${filter === f.key ? styles.filterOn : ""}`}
                  aria-pressed={filter === f.key}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {featured ? (
              <article className={styles.featured}>
                <div className={styles.featuredMedia}>
                  <Image
                    src={featured.photos[0].src}
                    alt={featured.photos[0].alt}
                    fill
                    preload
                    sizes='(max-width: 968px) 100vw, 55vw'
                    className={styles.image}
                  />
                  <span className={styles.lines} aria-hidden='true' />
                  <span className={styles.badge}>
                    {featured.sample ? "Sample · Next event" : "Next event"}
                  </span>
                </div>

                <div className={styles.featuredContent}>
                  <p className={styles.meta}>
                    <span className={styles.metaKind}>{featured.kindName}</span>
                    <span aria-hidden='true'>·</span>
                    <span>{featured.date}</span>
                  </p>
                  <h2 className={styles.featuredTitle}>{featured.title}</h2>
                  <p className={styles.summary}>{featured.summary}</p>

                  <ul className={styles.facts}>
                    <li>
                      <Calendar className={styles.factIcon} />
                      {featured.date}
                    </li>
                    <li>
                      <Clock className={styles.factIcon} />
                      {featured.time}
                    </li>
                    <li>
                      <Location className={styles.factIcon} />
                      {featured.venue}
                      {featured.price && ` · ${featured.price}`}
                    </li>
                  </ul>

                  {featured.href ? (
                    <Button href={featured.href} text='Get tickets' />
                  ) : (
                    <Button href={CONTACT.sms} text='Ask Dionna' />
                  )}
                </div>
              </article>
            ) : (
              <p className={styles.empty}>
                No upcoming events here yet. Follow{" "}
                <Link href={INSTAGRAM} className={styles.emptyLink}>
                  Dionna on Instagram
                </Link>{" "}
                to hear about the next one.
              </p>
            )}
          </div>
        </div>
      </LayoutWrapper>

      {rest.length > 0 && (
        <div className={styles.band}>
          <LayoutWrapper>
            <div className={styles.inner}>
              <ul className={`${card.cards} ${styles.cardGrid}`}>
                {rest.map((e) => (
                  <li key={e.id}>
                    <EventCard event={e} />
                  </li>
                ))}
              </ul>
            </div>
          </LayoutWrapper>
        </div>
      )}
    </section>
  );
}

/** The "More services" card from the service pages, plus the white guide
 *  lines on the photo. */
function EventCard({ event: e }: { event: ListedEvent }) {
  const body = (
    <>
      <span className={card.media}>
        <Image
          src={e.photos[0].src}
          alt=''
          fill
          sizes='(max-width: 868px) 100vw, 33vw'
          className={card.image}
        />
        <span className={styles.lines} aria-hidden='true' />
        <span className={card.badge}>
          {e.sample ? `Sample · ${e.kindName}` : e.kindName}
        </span>
      </span>
      <span className={card.top}>
        <span className={card.name}>{e.title}</span>
        {e.href && (
          <span className={card.circle} aria-hidden='true'>
            <Arrow className={card.arrow} />
          </span>
        )}
      </span>
      <span className={card.text}>{e.summary}</span>
      <span className={card.chips}>
        <span className={card.chip}>{e.date}</span>
        <span className={card.chip}>{e.time}</span>
        <span className={card.chip}>{e.venue}</span>
      </span>
    </>
  );

  return e.href ? (
    <Link href={e.href} className={card.card}>
      {body}
    </Link>
  ) : (
    <div className={card.card}>{body}</div>
  );
}
