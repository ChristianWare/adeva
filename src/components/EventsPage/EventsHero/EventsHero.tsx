import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import styles from "./EventsHero.module.css";

/** Same 2rem border and panel as the Services hero. */
export default function EventsHero() {
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />
        <div className={styles.inner}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Events", href: "/events" },
            ]}
          />
          <div className={styles.row}>
            <h1 className={`h2 ${styles.heading}`}>
              Gather, learn and reset together.
            </h1>
            <p className={styles.lead}>
              Group fascia classes and workshops across the Valley, often with
              partner studios, plus advanced training for certified
              practitioners.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
