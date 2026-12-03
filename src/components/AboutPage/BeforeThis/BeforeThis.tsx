"use client";

import Image from "next/image";
import { useState } from "react";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import styles from "./BeforeThis.module.css";

/** Facts from Dionna's own answers; nothing estimated. */
const SLIDES = [
  {
    value: "20+ years",
    label: "As a business owner, starting out selling burritos",
  },
  { value: "2020", label: "The year I began working with clients" },
  {
    value: "4 weeks+",
    label: "The youngest clients I see, with a parent in the room",
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** About page: where Dionna comes from. Heading, a small fact slider, a
 *  photo, and a few words on faith. Like Mesa Midnight's "Who we drive". */
export default function BeforeThis() {
  const [i, setI] = useState(0);
  const go = (d: number) =>
    setI((p) => (p + d + SLIDES.length) % SLIDES.length);
  const s = SLIDES[i];

  return (
    <section className={styles.section} aria-labelledby='before-heading'>
      <LayoutWrapper>
        <div className={styles.inner}>
          <div className={styles.top}>
            <SectionHeading text='Before this' className={styles.label} />
            <h2 id='before-heading' className={`h5 ${styles.heading}`}>
              From burritos to biomagnetism: twenty years of running my own
              businesses taught me that people remember how you make them feel,
              and I still work that way.
            </h2>
          </div>

          <div className={styles.meta}>
            <span className={styles.metaText}>Since 2020</span>
            <span className={styles.metaText}>Central Phoenix</span>
          </div>

          <div className={styles.grid}>
            <div className={styles.slider}>
              <div className={styles.slide} aria-live='polite'>
                <p key={i} className={styles.slideInner}>
                  <span className={styles.value}>{s.value}</span>
                  <span className={styles.slideLabel}>{s.label}</span>
                </p>
              </div>
              <div className={styles.controls}>
                <div className={styles.arrows}>
                  <button
                    type='button'
                    className={styles.arrow}
                    onClick={() => go(-1)}
                    aria-label='Previous'
                  >
                    <Arrow className={`${styles.arrowIcon} ${styles.left}`} />
                  </button>
                  <button
                    type='button'
                    className={styles.arrow}
                    onClick={() => go(1)}
                    aria-label='Next'
                  >
                    <Arrow className={`${styles.arrowIcon} ${styles.right}`} />
                  </button>
                </div>
                <span className={styles.counter}>
                  {pad(i + 1)}/{pad(SLIDES.length)}
                </span>
              </div>
            </div>

            <div className={styles.photo}>
              <Image
                src='/images/d13.jpg'
                alt='Dionna relaxing on the green sofa in her studio'
                fill
                sizes='(max-width: 568px) 100vw, (max-width: 1068px) 50vw, 30vw'
                className={styles.image}
              />
            </div>

            <div className={styles.text}>
              <p className={`textLead ${styles.copy}`}>
                My faith is at the center of everything I do. I see this work as
                a way to serve, and every person who walks through my door is
                welcomed with care.
              </p>
              <Button href='/book' text='Book a session' variant='link' />
            </div>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
