import Link from "next/link";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import EventCard from "@/components/EventsPage/EventCard/EventCard";
import type { ListedEvent } from "@/lib/events";
// Built from the "More services" section, so the two match.
import styles from "@/components/ServicePage/Related/Related.module.css";

/** Up to three other upcoming events, like "More services". */
export default function MoreEvents({ events }: { events: ListedEvent[] }) {
  if (events.length === 0) return null;
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text='More events' />
              <h2 className={`${styles.heading} h4`}>
                Other ways to gather with Dionna
              </h2>
            </div>
            <Link href='/events' className={styles.all}>
              All events →
            </Link>
          </header>

          <ul className={styles.cards}>
            {events.map((e) => (
              <li key={e.id}>
                <EventCard event={e} />
              </li>
            ))}
          </ul>
        </div>
      </LayoutWrapper>
    </section>
  );
}
