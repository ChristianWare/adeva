import Image from "next/image";
import Link from "next/link";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import Calendar from "@/components/shared/icons/Calendar/Calendar";
import Clock from "@/components/shared/icons/Clock/Clock";
import Location from "@/components/shared/icons/Location/Location";
import { eventPath, type ListedEvent } from "@/lib/events";
// The "More services" card from the service pages, so the two always match.
import card from "@/components/ServicePage/Related/Related.module.css";
import button from "@/components/shared/Button/Button.module.css";
import styles from "./EventCard.module.css";

/** The "More services" card (tag, title, arrow, line) plus the white
 *  guide lines on the photo, then the date, time and place on one line with
 *  the same icons as the large "Next event" card, and a View details
 *  button. The
 *  whole card links to the event's own page. */
export default function EventCard({ event: e }: { event: ListedEvent }) {
  return (
    <Link href={eventPath(e)} className={card.card}>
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
          {e.kindName}
        </span>
      </span>
      <span className={card.top}>
        <span className={card.name}>{e.title}</span>
        <span className={card.circle} aria-hidden='true'>
          <Arrow className={card.arrow} />
        </span>
      </span>
      <span className={card.text}>{e.summary}</span>
      <span className={styles.facts}>
        <span className={styles.fact}>
          <Calendar className={styles.factIcon} />
          {e.date}
        </span>
        <span className={styles.fact}>
          <Clock className={styles.factIcon} />
          {e.time}
        </span>
        <span className={styles.fact}>
          <Location className={styles.factIcon} />
          <span>
            {e.venue}
            {e.price && ` · ${e.price}`}
          </span>
        </span>
      </span>
      {/* The card is the link, so this is its button in looks only. */}
      <span className={styles.action}>
        <span className={`${button.btn} ${button.outline}`}>
          View details
          <span className={button.circle} aria-hidden='true'>
            <Arrow className={button.arrow} />
          </span>
        </span>
      </span>
    </Link>
  );
}
