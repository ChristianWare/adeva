import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Button from "@/components/shared/Button/Button";
import Nav from "@/components/shared/Nav/Nav";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import { BOOK_HREF } from "@/lib/booking";
import styles from "./HowItWorksHero.module.css";
import { fillSite } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

const FACTS = [
  "{hours}",
  "Studio in Central Phoenix · Fascia on Zoom",
  "HSA / FSA cards accepted",
];

/** Inside the 2rem border like the other heroes: the words centred on the
 *  photo, two buttons, and a tab in the page colour rising from the
 *  bottom edge with a few quick facts. */
export default async function HowItWorksHero() {
  const site = await getSite();
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Image
          src='/images/d18.jpg'
          alt='The Adeva4Wellness studio door, with the lotus logo on the glass'
          fill
          preload
          sizes='100vw'
          className={styles.image}
        />
        <div className={styles.overlay} aria-hidden='true' />

        <Nav />

        <div className={styles.content}>
          <Breadcrumbs
            variant='light'
            className={styles.crumbs}
            items={[
              { label: "Home", href: "/" },
              { label: "How it works", href: "/how-it-works" },
            ]}
          />
          <h1 className={`${styles.heading} h2`}>
            How it works, from booking to after your visit
          </h1>
          <p className={styles.lead}>
            Gentle, personal and at your pace. Here&apos;s what working with
            Dionna looks like, step by step.
          </p>

          <div className={styles.actions}>
            <Button
              href={BOOK_HREF}
              text='Book a session'
              variant='light'
              className={styles.primary}
            />
            <Button href='/services' text='Explore services' variant='cream' />
          </div>

          <p className={styles.since}>
            <span className={styles.sinceText}>
              Supporting clients
              <br />
              in Central Phoenix since
            </span>
            <span className={styles.sinceYear}>2020</span>
          </p>
        </div>

        <div className={styles.tab}>
          <ul className={styles.facts}>
            {FACTS.map((f) => (
              <li key={f} className={styles.fact}>
                <Lotus className={styles.factIcon} />
                {fillSite(f, site)}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
