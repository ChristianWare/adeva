import Image from "next/image";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import Button from "@/components/shared/Button/Button";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import { eventPath, toListed } from "@/lib/events";
import { EVENTS_TAG, siteEvents } from "@/lib/eventsData";
import EventCarousel from "./EventCarousel";
import styles from "./NextEvent.module.css";

/** How many upcoming events the home page shows. The rest are on the
 *  Events page. */
const SHOWN = 4;

export default async function NextEvent() {
  "use cache";
  // Re-checked every hour, so a finished event drops off on its own, and
  // at once when an event is published or changed in the admin.
  cacheTag(EVENTS_TAG);
  cacheLife("hours");
  const now = new Date();
  const upcoming = (await siteEvents()).filter((e) => new Date(e.end) > now);
  const shown = upcoming.slice(0, SHOWN).map(toListed);
  const more = upcoming.length - shown.length;

  return (
    <section>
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
          <h2 className={styles.heading}>
            {shown.length === 0
              ? "Events coming soon!"
              : shown.length > 1
                ? "Upcoming events"
                : "Upcoming event"}
          </h2>
          <p className={styles.lead}>
            Gather, move and reset together. Group fascia classes and workshops
            across the Valley, every month.
          </p>
        </header>

        {shown.length > 0 ? (
          <EventCarousel count={shown.length}>
            <ul
              className={`${styles.cards} ${styles[`count${shown.length}`]}`}
              aria-label='Upcoming events'
              data-track=''
            >
              {shown.map((e) => (
                <li key={e.id} className={styles.cardItem} data-slide=''>
                  <Link href={eventPath(e)} className={styles.eventCard}>
                    <span className={styles.media}>
                      <Image
                        src={e.photos[0].src}
                        alt=''
                        fill
                        sizes='(max-width: 568px) 80vw, (max-width: 1068px) 45vw, 25vw'
                        className={styles.photo}
                      />
                      <span className={styles.date}>{e.date}</span>
                    </span>
                    <span className={styles.body}>
                      <span className={styles.kind}>{e.kindName}</span>
                      <span className={styles.title}>{e.title}</span>
                      <span className={styles.meta}>
                        {e.time}
                        <br />
                        {e.venue}
                      </span>
                      <span className={styles.foot}>
                        <span className={styles.price}>
                          {e.price || "Details soon"}
                        </span>
                        <span className={styles.circle} aria-hidden='true'>
                          <Arrow className={styles.arrow} />
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </EventCarousel>
        ) : (
          <div className={`${styles.card} ${styles.empty}`}>
            <p className={styles.summary}>
              New classes and workshops are on the way. Follow along on
              Instagram so you don&apos;t miss the next one.
            </p>
            <Button
              href='https://www.instagram.com/a_deva4wellness'
              text='Follow @a_deva4wellness'
              variant='dark'
              target='_blank'
            />
          </div>
        )}

        {/* With nothing coming up, the Events page has nothing more. */}
        {shown.length > 0 && (
          <div className={styles.btnContainer}>
            <Button
              href='/events'
              text={
                more > 0
                  ? `See all ${upcoming.length} events`
                  : "See all events"
              }
              variant='cream'
              arrow={true}
            />
          </div>
        )}
      </div>
    </section>
  );
}
