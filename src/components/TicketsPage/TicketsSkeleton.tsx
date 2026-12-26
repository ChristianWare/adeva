import Nav from "@/components/shared/Nav/Nav";
import {
  Bone,
  Lines,
  LoadingNote,
} from "@/components/shared/Skeleton/Skeleton";
// Laid out by the real page's own styles (it shares the booking page's).
import hero from "@/components/BookPage/BookHero/BookHero.module.css";
import wizard from "@/components/BookPage/BookWizard/BookWizard.module.css";
import styles from "./TicketsSkeleton.module.css";

/** An event's tickets page while it loads
 *  (app/events/[slug]/tickets/page.tsx): the real nav on the green
 *  hero, then shapes for the heading, the event's date, time and place,
 *  the ticket form and the order summary beside it. */
export default function TicketsSkeleton() {
  return (
    <main>
      <LoadingNote what='Loading tickets' />

      <section className={hero.hero}>
        <div className={hero.frame}>
          <Nav />
          <div className={hero.inner}>
            <Bone w='34rem' h='1.8rem' light />
            <div className={hero.row}>
              <div className={styles.heroText}>
                <div className={`h2 ${hero.heading}`}>
                  <Lines n={1} last='8ch' light />
                </div>
                <Bone w='24rem' h='1.8rem' light className={styles.gap} />
              </div>
              <div className={hero.facts}>
                {["9rem", "14rem", "12rem"].map((w) => (
                  <div key={w} className={hero.fact}>
                    <Bone w='4rem' h='1.2rem' light />
                    <Bone w={w} h='1.8rem' light />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={wizard.section}>
        <div className={wizard.inner}>
          <div className={wizard.main}>
            <div className={`${wizard.pane} ${styles.pane}`}>
              <Bone w='20rem' h='3.2rem' />
              <div className={styles.text}>
                <Lines n={2} last='46%' />
              </div>
              <Bone w='22rem' h='5.6rem' r='99rem' />
              <div className={styles.fields}>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className={styles.field}>
                    <Bone w='9rem' h='1.3rem' />
                    <Bone w='100%' h='5.2rem' r='1.2rem' />
                  </div>
                ))}
              </div>
              <Bone w='100%' h='14rem' r='1.6rem' />
              <Bone w='20rem' h='5.6rem' r='99rem' />
            </div>
          </div>

          <aside className={wizard.side}>
            <div className={wizard.sticky}>
              <div className={`${wizard.summary} ${styles.summary}`}>
                <Bone w='11rem' h='1.4rem' light />
                <Bone w='80%' h='2.4rem' light />
                {[0, 1, 2].map((i) => (
                  <div key={i} className={styles.sumRow}>
                    <Bone w='7rem' h='1.4rem' light />
                    <Bone w='10rem' h='1.4rem' light />
                  </div>
                ))}
                <div className={styles.sumRow}>
                  <Bone w='6rem' h='2rem' light />
                  <Bone w='8rem' h='2.4rem' light />
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
