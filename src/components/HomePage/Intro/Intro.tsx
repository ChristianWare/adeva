import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import Target from "@/components/shared/icons/Target/Target";
import styles from "./Intro.module.css";

export default function Intro() {
  return (
    <section className={styles.intro}>
      <div className={styles.inner}>
        <SectionHeading text='Holistic wellness in Central Phoenix' />
        <h2 className={`h4 ${styles.text}`}>
          Dionna blends Biomagnetic Adjustment Therapy, gentle fascia work{" "}
          <Lotus className={`${styles.icon} ${styles.lotus}`} /> and emotional
          release to help your body find its natural balance and get to the root{" "}
          <Target className={styles.icon} /> of what you&apos;re feeling.
        </h2>
      </div>
    </section>
  );
}
