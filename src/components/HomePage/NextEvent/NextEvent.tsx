import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import { eventDate, eventPath, eventTime, nextEvent } from "@/lib/events";
import EventCarousel from "./EventCarousel";
import styles from "./NextEvent.module.css";

export default async function NextEvent() {
  "use cache";
  // Re-checked every hour, so a finished event drops off on its own.
  cacheLife("hours");
  const event = nextEvent();

  return (
    <section className={styles.section}>
      {/* <LayoutWrapper> */}
      <div className={styles.panel}>
        <Image
          src='/images/events/events-bg.jpg'
          alt=''
          fill
          sizes='100vw'
          className={styles.bg}
        />
        <span className={styles.overlay} aria-hidden='true' />

        <header className={styles.header}>
          <SectionHeading text='Events' variant='light' />
          <h2 className={styles.heading}>Upcoming event</h2>
          <p className={styles.lead}>
            Gather, move and reset together. Group fascia classes and workshops
            across the Valley, every month.
          </p>
          <div className={styles.btnContainer}>
            <Button
              href='/events'
              text='See all events'
              variant='cream'
              arrow={true}
            />
          </div>
        </header>

        {event ? (
          <article className={styles.card}>
            <div className={styles.info}>
              <span className={styles.date}>{eventDate(event)}</span>
              <h3 className={`h5 ${styles.title}`}>{event.title}</h3>
              <p className={styles.where}>{event.venue}</p>
              <p className={styles.meta}>
                {eventTime(event)} · {event.price}
              </p>
              <p className={styles.summary}>{event.summary}</p>
              <div className={styles.actions}>
                <Button
                  // href={event.href ?? "/events"}
                  href='events/full-body-fascia-workshop-2026-12-06'
                  text='More details'
                  variant='dark'
                />
                {/* Shown on phones only. */}
                {/* <Link href={eventPath(event)} className={styles.details}>
                  View details →
                </Link> */}
              </div>
            </div>
            <EventCarousel photos={event.photos} />
          </article>
        ) : (
          <div className={`${styles.card} ${styles.empty}`}>
            <p className={styles.summary}>
              New classes are added every month. Follow along on Instagram so
              you don&apos;t miss the next one.
            </p>
            <Button
              href='https://www.instagram.com/a_deva4wellness'
              text='Follow @a_deva4wellness'
              variant='dark'
              target='_blank'
            />
          </div>
        )}
        <div className={styles.btnContainerii}>
          <Button
            href='/events'
            text='See all events'
            variant='cream'
            arrow={true}
          />
        </div>
      </div>
      {/* </LayoutWrapper> */}
    </section>
  );
}
