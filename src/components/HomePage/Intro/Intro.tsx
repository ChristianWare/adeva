import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import Breath from "@/components/shared/icons/Breath/Breath";
import Droplet from "@/components/shared/icons/Droplet/Droplet";
import styles from "./Intro.module.css";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import ScrollRevealText from "@/components/shared/ScrollRevealText/ScrollRevealText";

const FEATURES = [
  { label: "Biomagnetic Adjustment Therapy", Icon: Magnet },
  { label: "Fascia Maneuvers", Icon: Breath },
  { label: "Emotional Release", Icon: Droplet },
];

export default function Intro() {
  return (
    <section id='intro' className={styles.intro}>
      <LayoutWrapper>
        <div className={styles.inner}>
          {/* <SectionHeading text='Holistic wellness in Central Phoenix' /> */}
          <Lotus className={styles.lotus} />

          <ScrollRevealText
            as='h2'
            className={`h4 ${styles.text}`}
            text='Dionna blends Biomagnetic Adjustment Therapy, gentle fascia work and emotional release to help your body find its natural balance and get to the root of what you’re feeling.'
          />
          <span className={styles.line} aria-hidden='true' />
          <ul className={styles.features}>
            {FEATURES.map(({ label, Icon }) => (
              <li key={label} className={styles.feature}>
                <Icon className={styles.featureIcon} />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </LayoutWrapper>
    </section>
  );
}
