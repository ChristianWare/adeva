import Image from "next/image";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import { BOOK_HREF } from "@/lib/booking";
import styles from "./Visit.module.css";
import { getSite } from "@/lib/siteSettings";

const HOURS = [
  { day: "Monday – Tuesday", time: "Closed" },
  { day: "Wednesday – Friday", time: "11:00 am – 5:00 pm" },
  { day: "Saturday – Sunday", time: "Closed" },
];

const WHERE = [
  "One-on-one sessions — the studio in Central Phoenix",
  "Fascia one-on-one — also on Zoom",
  "Classes & workshops — around the Valley",
];

/** Where and when. The studio address is only shared after booking, so a
 *  photo of the studio takes the place of a map. */
export default async function Visit() {
  const site = await getSite();
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.grid}>
          <div className={styles.content}>
            <SectionHeading text='(01) Visit' />
            <h2 className={`h4 ${styles.heading}`}>
              Find the studio in Central Phoenix
            </h2>
            <p className={styles.address}>
              {site.area}
              <span>Full address and parking directions when you book.</span>
            </p>

            <p className={styles.status}>
              <span className={styles.statusDot} aria-hidden='true' />
              Open Wednesday to Friday, by appointment
            </p>

            <dl className={styles.hours}>
              {HOURS.map((h) => (
                <div key={h.day} className={styles.hour}>
                  <dt>{h.day}</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>

            <p className={styles.subLabel}>Where sessions happen</p>
            <ul className={styles.where}>
              {WHERE.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>

          <div className={styles.media}>
            <Image
              src='/images/other4.png'
              alt="Dionna's studio in Central Phoenix"
              fill
              sizes='(max-width: 968px) 100vw, 50vw'
              className={styles.image}
            />
            <div className={styles.card}>
              <span className={styles.cardName}>Adeva4Wellness</span>
              <span className={styles.cardText}>
                {site.area} · address when you book
              </span>
            </div>
            <Button
              href={BOOK_HREF}
              text='Book a session'
              variant='cream'
              className={styles.book}
            />
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
