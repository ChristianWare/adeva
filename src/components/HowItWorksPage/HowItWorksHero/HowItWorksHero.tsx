import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import styles from "./HowItWorksHero.module.css";

/** Built like the About hero (2rem border, darkened photo, nav inside the
 *  frame), without the smaller overlapping photo. */
export default function HowItWorksHero() {
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Image
          src='/images/d18.jpg'
          alt='The Adeva4Wellness studio door, with the lotus logo on the glass'
          fill
          preload
          sizes='100vw'
          className={styles.image}
        />
        <div className={styles.overlay} aria-hidden='true' />

        <Nav />

        <div className={styles.content}>
          <Breadcrumbs
            variant='light'
            items={[
              { label: "Home", href: "/" },
              { label: "How it works", href: "/how-it-works" },
            ]}
          />

          <div className={styles.top}>
            <h1 className={styles.heading}>How it works</h1>
            <div className={styles.aside}>
              <p className={styles.eyebrow}>
                ( Book · Prepare · Visit · After )
              </p>
              <p className={styles.lead}>
                From choosing a session to what happens after your visit,
                here&apos;s what working with Dionna looks like, step by step.
                Gentle, personal and at your pace.
              </p>
            </div>
          </div>
        </div>

        <span className={styles.tag}>
          <span className={styles.tagDot} aria-hidden='true' />
          The studio, Central Phoenix
        </span>
      </div>
    </section>
  );
}
