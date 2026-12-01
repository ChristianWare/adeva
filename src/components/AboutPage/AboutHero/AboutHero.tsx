import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import Nav from "@/components/shared/Nav/Nav";
import styles from "./AboutHero.module.css";

export default function AboutHero() {
  return (
    <section className={styles.hero}>
      {/* Same 2rem border as the home hero, so the nav sits the same way. */}
      <div className={styles.navSlot}>
        <Nav />
      </div>

      <LayoutWrapper paddingNone='paddingNone'>
        <div className={styles.inner}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "About", href: "/about" },
            ]}
          />

          <div className={styles.top}>
            <h1 className={styles.heading}>Welcome to my studio</h1>
            <div className={styles.aside}>
              <p className={styles.eyebrow}>( Since 2020 — Central Phoenix )</p>
              <p className={styles.lead}>
                Herbalist, Biomagnetic practitioner and instructor, and someone
                who found this work when I needed it most. I&apos;m here to help
                you slow down, listen to your body and find the root of what
                you&apos;re feeling.
              </p>
            </div>
          </div>

          <div className={styles.media}>
            <div className={styles.main}>
              <Image
                src='/images/other4.png'
                alt='The Adeva4Wellness studio: a green sofa, a fig tree and soft light'
                fill
                preload
                sizes='(max-width: 1400px) 100vw, 1360px'
                className={styles.mainImage}
              />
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
        </div>
      </LayoutWrapper>
    </section>
  );
}
