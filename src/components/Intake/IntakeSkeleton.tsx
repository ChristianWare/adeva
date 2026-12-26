import {
  Bone,
  Lines,
  LoadingNote,
} from "@/components/shared/Skeleton/Skeleton";
import wizard from "@/components/BookPage/BookWizard/BookWizard.module.css";
import page from "./IntakeLinkForm.module.css";
import styles from "./IntakeSkeleton.module.css";

/** The intake form opened from an email, while it loads: the same card on
 *  the same tan page, with shapes for the heading, the booking's details
 *  and the first questions. */
export default function IntakeSkeleton() {
  return (
    <main className={page.page}>
      <LoadingNote what='Loading your form' />
      <div className={page.frame}>
        <div className={wizard.pane}>
          <p className={page.kicker}>Adeva4Wellness</p>
          <Bone w='min(100%, 34rem)' h='3.6rem' />
          <div className={styles.lead}>
            <Lines n={2} last='60%' />
          </div>
          <div className={page.summary}>
            {[0, 1, 2].map((i) => (
              <div key={i}>
                <Bone w='7rem' h='1.4rem' />
                <Bone w={i % 2 ? "16rem" : "22rem"} h='1.4rem' />
              </div>
            ))}
          </div>
          <div className={styles.fields}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className={styles.field}>
                <Bone w='10rem' h='1.3rem' />
                <Bone w='100%' h='5.2rem' r='1.2rem' />
              </div>
            ))}
          </div>
          <Bone w='100%' h='12rem' r='1.2rem' className={styles.block} />
          <Bone w='18rem' h='5.6rem' r='99rem' className={styles.block} />
        </div>
      </div>
    </main>
  );
}
