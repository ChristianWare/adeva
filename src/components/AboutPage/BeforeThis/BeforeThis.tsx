"use client";

import Image from "next/image";
import { useState } from "react";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";
import { factsOf } from "@/lib/siteInfo";
import styles from "./BeforeThis.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

/** About page: where Dionna comes from. Heading, a small fact slider, a
 *  photo, and a few words on faith. Like Mesa Midnight's "Who we drive".
 *
 *  The words are Dionna's own, and she can change them in the admin
 *  (Settings > About page); the ones in lib/siteInfo.ts show until she
 *  does. */
export default function BeforeThis() {
  const site = useSite();
  const slides = factsOf(site.beforeFacts);
  const [n, setN] = useState(0);
  const i = slides.length ? n % slides.length : 0;
  const go = (d: number) =>
    setN((i + d + slides.length) % Math.max(slides.length, 1));
  const s = slides[i];

  return (
    <section className={styles.section} aria-labelledby='before-heading'>
      <LayoutWrapper>
        <div className={styles.inner}>
          <div className={styles.top}>
            <SectionHeading text='Before this' className={styles.label} />
            <h2 id='before-heading' className={`h5 ${styles.heading}`}>
              {site.beforeHeading}
            </h2>
          </div>

          <div className={styles.meta}>
            <span className={styles.metaText}>Since 2020</span>
            <span className={styles.metaText}>Central Phoenix</span>
          </div>

          <div className={styles.grid}>
            <div className={styles.slider}>
              <div className={styles.slide} aria-live='polite'>
                {s && (
                  <p key={i} className={styles.slideInner}>
                    <span className={styles.value}>{s.value}</span>
                    <span className={styles.slideLabel}>{s.label}</span>
                  </p>
                )}
              </div>
              {slides.length > 1 && (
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
                      <Arrow
                        className={`${styles.arrowIcon} ${styles.right}`}
                      />
                    </button>
                  </div>
                  <span className={styles.counter}>
                    {pad(i + 1)}/{pad(slides.length)}
                  </span>
                </div>
              )}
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
              <p className={`textLead ${styles.copy}`}>{site.beforeText}</p>
              <Button href='/book' text='Book a session' variant='link' />
            </div>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
