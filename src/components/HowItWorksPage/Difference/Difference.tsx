import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import styles from "./Difference.module.css";

/** What a session is, and what it isn't, from Dionna's own descriptions. */
const ROWS = [
  { isnt: "Rushed", is: "Unhurried: about 2 hours for a first session" },
  { isnt: "One-size-fits-all", is: "Personal to your goals" },
  { isnt: "Painful or invasive", is: "Gentle, and you stay fully clothed" },
  {
    isnt: "A diagnosis or medical care",
    is: "Support for your body's balance",
  },
  { isnt: "A replacement for your doctor", is: "Alongside your medical care" },
];

export default function Difference() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <SectionHeading text='Know what to expect' />
            <h2 className={`h3 ${styles.heading}`}>
              What a session is, and what it isn&apos;t
            </h2>
          </header>

          <div className={styles.table} role='table'>
            <div className={styles.headRow} role='row'>
              <span className={styles.headIsnt} role='columnheader'>
                A session isn&apos;t
              </span>
              <span className={styles.headIs} role='columnheader'>
                A session is
              </span>
            </div>
            {ROWS.map((r) => (
              <div key={r.is} className={styles.row} role='row'>
                <span className={styles.isnt} role='cell'>
                  {r.isnt}
                  <span className={styles.x} aria-hidden='true' />
                </span>
                <span className={styles.is} role='cell'>
                  <span className={styles.tick} aria-hidden='true' />
                  {r.is}
                </span>
              </div>
            ))}
          </div>

          <p className={styles.note}>
            Whether you&apos;re looking for the root of what you&apos;re
            feeling, carrying stress you&apos;d like to let go of, or simply
            want to stay well, Dionna meets you where you are. Results are based
            on each individual.
          </p>
        </div>
      </LayoutWrapper>
    </section>
  );
}
