import Image from "next/image";
import Link from "next/link";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import styles from "./IntroCards.module.css";

const CARDS = [
  {
    title: "Biomagnetic Therapy",
    tags: "Magnets · Balance · Root cause",
    href: "/biomagnetic-therapy-phoenix",
    image: "/images/other1.jpg",
    alt: "Pads placed along a woman's neck and shoulders",
  },
  {
    title: "Fascia Maneuvers",
    tags: "Movement · Breath · Release",
    href: "/fascia-maneuvers-phoenix",
    image: "/images/other3.jpg",
    alt: "A practitioner's hands resting on a woman's shoulders",
  },
  {
    title: "Emotional Release",
    tags: "Essential oils · Bach flowers",
    href: "/emotional-release-therapy-phoenix",
    image: "/images/other2.jpg",
    alt: "A woman resting while a practitioner cradles her head",
  },
];

export default function IntroCards() {
  return (
    <ul className={styles.cards}>
      {CARDS.map((c, i) => (
        <li key={c.href} className={styles.item}>
          <Link href={c.href} className={styles.card}>
            <Image
              src={c.image}
              alt={c.alt}
              fill
              sizes='(max-width: 568px) 82vw, (max-width: 968px) 58vw, 33vw'
              className={styles.image}
            />
            <span className={styles.shade} aria-hidden='true' />
            <span className={styles.number}>
              ({String(i + 1).padStart(2, "0")})
            </span>
            <span className={styles.bottom}>
              <span className={styles.copy}>
                <span className={styles.title}>{c.title}</span>
                <span className={styles.tags}>{c.tags}</span>
              </span>
              <span className={styles.circle} aria-hidden='true'>
                <Arrow className={styles.arrow} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
