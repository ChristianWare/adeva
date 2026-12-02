import Image from "next/image";
import Link from "next/link";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import { eventPath, type ListedEvent } from "@/lib/events";
// The "More services" card from the service pages, so the two always match.
import card from "@/components/ServicePage/Related/Related.module.css";
import styles from "./EventCard.module.css";

/** The "More services" card, with every part of it (tag, title, arrow,
 *  line, chips) plus the white guide lines on the photo. Links to the
 *  event's own page. */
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
          {e.sample ? `Sample · ${e.kindName}` : e.kindName}
        </span>
      </span>
      <span className={card.top}>
        <span className={card.name}>{e.title}</span>
        <span className={card.circle} aria-hidden='true'>
          <Arrow className={card.arrow} />
        </span>
      </span>
      <span className={card.text}>{e.summary}</span>
      <span className={card.chips}>
        <span className={card.chip}>{e.date}</span>
        <span className={card.chip}>{e.time}</span>
        <span className={card.chip}>{e.venue}</span>
      </span>
    </Link>
  );
}
