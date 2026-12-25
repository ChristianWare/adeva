import Image from "next/image";
import Link from "next/link";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import Calendar from "@/components/shared/icons/Calendar/Calendar";
import Clock from "@/components/shared/icons/Clock/Clock";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Location from "@/components/shared/icons/Location/Location";
import Money from "@/components/shared/icons/Money/Money";
import Together from "@/components/shared/icons/Together/Together";
import type { ListedEvent } from "@/lib/events";
import styles from "./EventDetails.module.css";
import RichText from "@/components/shared/RichText/RichText";
import TicketArea from "./TicketArea";
import TicketButton from "./TicketButton";
import VenueMap from "./VenueMap";
import { getSite } from "@/lib/siteSettings";

/** The event's details on the left; the ticket card and host card on the
 *  right, staying on screen while the details scroll. */
export default async function EventDetails({
  event: e,
}: {
  event: ListedEvent;
}) {
  const site = await getSite();
  const rows = [
    { label: "Type", value: e.kindName, Icon: Leaf },
    { label: "Date", value: e.date, Icon: Calendar },
    { label: "Time", value: e.time, Icon: Clock },
    { label: "Where", value: e.venue, Icon: Location },
    { label: "Price", value: e.price || "Coming soon", Icon: Money },
    { label: "Host", value: "Dionna Carranza", Icon: Together },
  ];
  const venuePhoto = e.photos[1] ?? e.photos[0];

  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.grid}>
          <div className={styles.main}>
            <p className={styles.lead}>{e.summary}</p>

            {(e.aboutDoc || e.about) && (
              <div className={styles.block}>
                <h2 className={styles.blockTitle}>About this event</h2>
                {/* Written in the admin's editor, with its headings and
                    lists; or an older event's plain paragraphs. */}
                {e.aboutDoc ? (
                  <RichText doc={e.aboutDoc} />
                ) : (
                  e.about?.map((t) => (
                    <p key={t} className={styles.text}>
                      {t}
                    </p>
                  ))
                )}
                <p className={styles.small}>
                  Results are based on each individual.
                </p>
              </div>
            )}

            {e.experience && (
              <div className={styles.block}>
                <h2 className={styles.blockTitle}>
                  What you&apos;ll experience
                </h2>
                <ul className={styles.checks}>
                  {e.experience.map((t) => (
                    <li key={t}>
                      <span className={styles.tick} aria-hidden='true' />
                      {t}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={styles.block}>
              <h2 className={styles.blockTitle}>Date &amp; time</h2>
              <ul className={styles.schedule}>
                <li>
                  <span className={styles.dot} aria-hidden='true' />
                  <div>
                    <p className={styles.slotTitle}>
                      {e.longDate} · {e.time}
                    </p>
                    <p className={styles.slotSub}>{e.length} · Arizona time</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className={styles.block}>
              <h2 className={styles.blockTitle}>The venue</h2>
              <p className={styles.text}>
                <strong className={styles.venueName}>{e.venue}</strong>
                <br />
                {e.address}
              </p>
              {e.location ? (
                <VenueMap
                  lat={e.location.lat}
                  lng={e.location.lng}
                  label={e.venue}
                  photo={venuePhoto}
                />
              ) : (
                <div className={styles.venuePhoto}>
                  <Image
                    src={venuePhoto.src}
                    alt={venuePhoto.alt}
                    fill
                    sizes='(max-width: 968px) 100vw, 60vw'
                    className={styles.image}
                  />
                </div>
              )}
              {e.address && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    [e.venue, e.address].filter(Boolean).join(", "),
                  )}`}
                  className={styles.directions}
                  target='_blank'
                  rel='noopener noreferrer'
                >
                  Get directions →
                </a>
              )}
            </div>
          </div>

          <aside className={styles.side}>
            <div className={styles.sticky}>
              <div className={styles.ticket}>
                <p className={styles.price}>
                  {e.price || "Details coming soon"}
                </p>
                <p className={styles.priceNote}>
                  {e.ticketNote ??
                    (e.tickets
                      ? e.tickets.priceCents
                        ? "Per ticket"
                        : "Free · save your spot"
                      : "Per person")}
                </p>
                <TicketArea end={e.end}>
                  {e.tickets ? (
                    <TicketButton event={e} />
                  ) : e.href ? (
                    <Button
                      href={e.href}
                      text='Get tickets'
                      className={styles.button}
                    />
                  ) : (
                    <Button
                      href={site.sms}
                      text='Ask Dionna'
                      className={styles.button}
                    />
                  )}
                </TicketArea>
                <dl className={styles.rows}>
                  {rows.map(({ label, value, Icon }) => (
                    <div key={label} className={styles.row}>
                      <dt>
                        <Icon className={styles.rowIcon} />
                        {label}
                      </dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className={styles.host}>
                <span className={styles.avatar}>
                  <Image
                    src='/images/d6.jpg'
                    alt=''
                    fill
                    sizes='56px'
                    className={styles.image}
                  />
                </span>
                <p className={styles.hostName}>Dionna Carranza</p>
                <p className={styles.hostText}>
                  Certified Herbalist and Biomagnetic practitioner and
                  instructor, leading Human Garage Fascia Maneuvers classes
                  across the Valley. Working with clients since 2020.
                </p>
                <Link href={site.sms} className={styles.hostLink}>
                  Questions? Text Dionna →
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </LayoutWrapper>
    </section>
  );
}
