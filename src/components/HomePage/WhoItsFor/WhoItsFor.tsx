import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import WhoRows from "./WhoRows";
import styles from "./WhoItsFor.module.css";

export default function WhoItsFor() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.panel}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text="Who it's for" variant='light' />
              <h2 className={styles.heading}>
                Ready to look{" "}
                <span className={styles.headingSoft}>for the root cause.</span>
              </h2>
            </div>
            <p className={styles.hint} aria-hidden='true'>
              <span className={styles.hintDot} />
              Hover a row
            </p>
          </header>

          <WhoRows />

          <p className={styles.note}>
            Biomagnetic sessions aren&apos;t suitable for anyone with a
            pacemaker or other implanted electronic device (such as an ICD,
            insulin pump or nerve stimulator), or during pregnancy. Not sure?
            Text Dionna before you book.
          </p>
        </div>
      </LayoutWrapper>
    </section>
  );
}
