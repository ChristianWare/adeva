import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import styles from "./ServicesHero.module.css";

const PHOTOS = [
  { src: "/images/d3.jpg", alt: "Dionna reviewing a body chart" },
  { src: "/images/d14.jpg", alt: "Dionna holding a shell bowl and sage" },
  {
    src: "/images/d11.jpg",
    alt: "Dionna with a small bottle by the herb shelves",
  },
  {
    src: "/images/other2.jpg",
    alt: "A client resting while a practitioner cradles her head",
  },
  { src: "/images/d2.jpg", alt: "Dionna on the session table" },
  { src: "/images/d7.jpg", alt: "Essential oils on the studio shelves" },
  { src: "/images/d15.jpg", alt: "Dionna holding a shell and sage" },
  { src: "/images/d4.jpg", alt: "Dionna misting the session table" },
];

/** The photos run twice in a row so the strip can loop without a jump. */
const STRIP = [...PHOTOS, ...PHOTOS];

export default function ServicesHero() {
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />

        <div className={styles.inner}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Services", href: "/services" },
            ]}
          />
          <h1 className={styles.heading}>Gentle sessions for body and mind</h1>
          <p className={`textLead ${styles.lead}`}>
            Biomagnetic Adjustment Therapy, fascia maneuvers, emotional trauma
            release and sessions for little ones. Every session is personal, and
            every one starts with what you&apos;re feeling.
          </p>
        </div>

        {/* A slow, endless strip of photos that fades out at both edges. */}
        <div className={styles.carousel}>
          <ul className={styles.track}>
            {STRIP.map((p, i) => {
              const repeat = i >= PHOTOS.length;
              return (
                <li
                  key={`${p.src}-${i}`}
                  className={styles.slide}
                  aria-hidden={repeat || undefined}
                >
                  <Image
                    src={p.src}
                    alt={repeat ? "" : p.alt}
                    fill
                    preload={i < 4}
                    sizes='(max-width: 568px) 200px, (max-width: 768px) 280px, 400px'
                    className={styles.image}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
