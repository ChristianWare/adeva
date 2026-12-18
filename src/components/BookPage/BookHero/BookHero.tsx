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

/** Same 2rem border and panel as the Services hero. */
export default async function BookHero() {
  const site = await getSite();
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />
        <div className={styles.inner}>
          <Breadcrumbs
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
