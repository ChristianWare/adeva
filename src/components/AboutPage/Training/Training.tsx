import Image from "next/image";
import Link from "next/link";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import Breath from "@/components/shared/icons/Breath/Breath";
import Droplet from "@/components/shared/icons/Droplet/Droplet";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import styles from "./Training.module.css";

const ROWS = [
  {
    title: "Biomagnetic Adjustment Therapy",
    text: "I practice biomagnetism with clients and offer advanced training to certified, experienced practitioners.",
    Icon: Magnet,
    image: "/images/d2.jpg",
    focus: "40%",
  },
  {
    title: "Certified Herbalist",
    text: "Certified through SWHerbs, with herbal knowledge I can draw on to support your sessions.",
    Icon: Leaf,
    image: "/images/d11.jpg",
    focus: "35%",
  },
  {
    title: "Emotional Trauma Release",
    text: "Certified in working with essential oils and Bach flowers to release stress and emotion held in the body.",
    Icon: Droplet,
    image: "/images/d4.jpg",
    focus: "45%",
  },
  {
    title: "Fascia maneuvers",
    text: "Human Garage Fascia Maneuvers: slow, simple movements and breath that ease tension, one-on-one and in group classes across the Valley.",
    Icon: Breath,
    image: "/images/other3.jpg",
    focus: "20%",
  },
];

export default function Training() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <SectionHeading text='Training' />
            <h2 className={styles.heading}>Always learning</h2>
          </header>

          <ul className={styles.list}>
            {ROWS.map(({ title, text, Icon, image, focus }) => (
              <li key={title}>
                <Link href='/#' className={styles.row}>
                  <span className={styles.iconBox}>
                    <Icon className={styles.icon} />
                  </span>
                  <span className={styles.copy}>
                    <span className={styles.title}>{title}</span>
                    <span className={styles.text}>{text}</span>
                  </span>
                  <span className={styles.media}>
                    <Image
                      src={image}
                      alt=''
                      fill
                      sizes='(max-width: 568px) 100vw, 220px'
                      className={styles.image}
                      style={{ objectPosition: `center ${focus}` }}
                    />
                  </span>
                  <span className={styles.circle} aria-hidden='true'>
                    <Arrow className={styles.arrow} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </LayoutWrapper>
    </section>
  );
}
