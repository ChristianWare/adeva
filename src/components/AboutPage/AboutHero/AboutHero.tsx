import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import styles from "./AboutHero.module.css";

/** Built like the home hero: a 2rem page-coloured border around a rounded
 *  photo, darkened a little, with the nav hanging from its top edge. The
 *  words sit on the photo; Dionna's photo overlaps its bottom edge. */
export default function AboutHero() {
  return (
    <section className={styles.hero}>
      <div className={styles.stage}>
        <div className={styles.frame}>
          <Image
            src='/images/other4.png'
            alt='The Adeva4Wellness studio: a green sofa, a fig tree and soft light'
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
                { label: "About", href: "/about" },
              ]}
            />

            <div className={styles.top}>
              <h1 className={styles.heading}>Welcome to my studio</h1>
              <div className={styles.aside}>
                <p className={styles.eyebrow}>
                  ( Since 2020 — Central Phoenix )
                </p>
                <p className={styles.lead}>
                  Herbalist, Biomagnetic practitioner and Instructor, and
                  someone who found this work when I needed it most. I&apos;m
                  here to help you slow down, listen to your body and find the
                  root of what you&apos;re feeling.
                </p>
              </div>
            </div>
          </div>

          <span className={styles.tag}>
            <span className={styles.tagDot} aria-hidden='true' />
            The studio, Central Phoenix
          </span>
        </div>

        <div className={styles.inset}>
          <Image
            src='/images/d10.jpg'
            alt='Dionna at the studio door'
            fill
            sizes='300px'
            className={styles.insetImage}
          />
        </div>
      </div>
    </section>
  );
}
