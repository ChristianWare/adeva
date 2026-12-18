import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import styles from "./BookHero.module.css";
import { fillSite } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

const FACTS = [
  { label: "Hours", value: "{hoursShort}" },
  { label: "Deposit", value: "Holds your spot" },
  { label: "Where", value: "Central Phoenix · Zoom" },
];

/** The About hero's studio photo, a little darkened, inside the same 2rem
 *  border, with the words in cream and tan over it. */
export default async function BookHero() {
  const site = await getSite();
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Image
          src='/images/other4.png'
          alt=''
          fill
          preload
          sizes='100vw'
          className={styles.image}
        />
        <div className={styles.overlay} aria-hidden='true' />
        <Nav />
        <div className={styles.inner}>
          <Breadcrumbs
            variant='light'
            items={[
              { label: "Home", href: "/" },
              { label: "Book", href: "/book" },
            ]}
          />
          <div className={styles.row}>
            <div>
              <h1 className={`h2 ${styles.heading}`}>Book a session</h1>
              <p className={styles.lead}>
                Four quick steps: your session, a time, your details, then a
                small deposit. You&apos;ll get a confirmation by email right
                away.
              </p>
            </div>
            <dl className={styles.facts}>
              {FACTS.map((f) => (
                <div key={f.label} className={styles.fact}>
                  <dt className={styles.factLabel}>{f.label}</dt>
                  <dd className={styles.factValue}>
                    {fillSite(f.value, site)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
