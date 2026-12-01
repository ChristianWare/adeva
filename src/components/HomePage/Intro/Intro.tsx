import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Link from "next/link";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import Breath from "@/components/shared/icons/Breath/Breath";
import Droplet from "@/components/shared/icons/Droplet/Droplet";
import styles from "./Intro.module.css";
import LayoutWrapper from "@/components/shared/LayoutWrapper";

const FEATURES = [
  {
    label: "Biomagnetic Therapy",
    href: "/biomagnetic-therapy-phoenix",
    Icon: Magnet,
  },
  {
    label: "Fascia Maneuvers",
    href: "/fascia-maneuvers-phoenix",
    Icon: Breath,
  },
  {
    label: "Emotional Release",
    href: "/emotional-release-therapy-phoenix",
    Icon: Droplet,
  },
];

export default function Intro() {
  return (
    <section className={styles.intro}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <SectionHeading text='Holistic wellness in Central Phoenix' />
          <h2 className={`h4 ${styles.text}`}>
            Dionna blends Biomagnetic Adjustment Therapy, gentle fascia work and
            emotional release to help your body find its natural balance and get
            to the root of what you&apos;re feeling.
          </h2>
          <span className={styles.line} aria-hidden='true' />
          <ul className={styles.features}>
            {FEATURES.map(({ label, href, Icon }) => (
              <li key={href}>
                <Link href={href} className={styles.feature}>
                  <Icon className={styles.featureIcon} />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </LayoutWrapper>
    </section>
  );
}
