import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import Target from "@/components/shared/icons/Target/Target";
import IntroCards from "./IntroCards";
import styles from "./Intro.module.css";
import LayoutWrapper from "@/components/shared/LayoutWrapper";

export default function Intro() {
  return (
    <section className={styles.intro}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <SectionHeading text='Holistic wellness in Central Phoenix' />
          <h2 className={`h4 ${styles.text}`}>
            Dionna blends Biomagnetic Adjustment Therapy, gentle fascia work{" "}
            <Lotus className={`${styles.icon} ${styles.lotus}`} /> and emotional
            release to help your body find its natural balance and get to the
            root <Target className={styles.icon} /> of what you&apos;re feeling.
          </h2>
          <IntroCards />
        </div>
      </LayoutWrapper>
    </section>
  );
}
