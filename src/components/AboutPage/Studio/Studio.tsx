"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Breath from "@/components/shared/icons/Breath/Breath";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import styles from "./Studio.module.css";
import { fillSite } from "@/lib/siteInfo";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";

const SLIDES = [
  {
    name: "The sitting room",
    short: "Where you settle in",
    title: "A calm place to land",
    text: "Soft light, a green velvet sofa and room to breathe. Take a moment to settle in before your session.",
    image: "/images/other4.png",
    alt: "The studio sitting room with a green sofa and a fig tree",
    focus: "55%",
  },
  {
    name: "The session table",
    short: "Biomagnetic sessions",
    title: "Rest and let go",
    text: "Where Biomagnetic sessions happen. You stay fully clothed, get comfortable and simply rest.",
    image: "/images/d2.jpg",
    alt: "Dionna sitting on the session table",
    focus: "40%",
  },
  {
    name: "Herbs and oils",
    short: "Emotional release",
    title: "Nature on every shelf",
    text: "Herbs, essential oils and Bach flowers, used in emotional release work and herbal support.",
    image: "/images/d11.jpg",
    alt: "Dionna holding a small bottle in front of shelves of herbs",
    focus: "35%",
  },
  {
    name: "The front door",
    short: "Central Phoenix",
    title: "Come on in",
    text: "Central Phoenix (85012), {hours}. The full address and parking come with your booking.",
    image: "/images/d18.jpg",
    alt: "The Adeva4Wellness door with the lotus logo",
    focus: "35%",
  },
];

const EVERY_MS = 6000;

export default function Studio() {
  const site = useSite();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const s = SLIDES[index];

  // Moves on by itself; pauses on hover or focus and for reduced motion.
  // Picking a photo restarts the timer from that photo.
  useEffect(() => {
    if (paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(
      () => setIndex((i) => (i + 1) % SLIDES.length),
      EVERY_MS,
    );
    return () => window.clearTimeout(id);
  }, [index, paused]);

  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div
          className={styles.panel}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          <div className={styles.inner}>
            <header className={styles.header}>
              <SectionHeading text='The studio' variant='light' />
              <h2 className={styles.heading}>
                A calm space in Central Phoenix
              </h2>
              <p className={styles.lead}>
                A quiet room made for slowing down: soft light, natural aromas
                and a comfortable table.
              </p>
            </header>

            <div className={styles.grid}>
              <div className={styles.photo}>
                {SLIDES.map((sl, i) => (
                  <Image
                    key={sl.image}
                    src={sl.image}
                    alt={i === index ? sl.alt : ""}
                    aria-hidden={i !== index || undefined}
                    fill
                    sizes='(max-width: 968px) 90vw, 30vw'
                    className={`${styles.image} ${i === index ? styles.imageOn : ""}`}
                    style={{ objectPosition: `center ${sl.focus}` }}
                  />
                ))}
              </div>

              <div className={styles.tiles} aria-hidden='true'>
                <span className={`${styles.tile} ${styles.tileTan}`}>
                  <Lotus className={styles.tileLotus} />
                </span>
                <span className={`${styles.tile} ${styles.tileCream}`}>
                  <Leaf className={styles.tileIcon} />
                </span>
                <span className={`${styles.tile} ${styles.tileSand}`}>
                  <Breath className={styles.tileIcon} />
                </span>
              </div>

              <div className={styles.card} aria-live='polite'>
                <div key={index} className={styles.cardInner}>
                  <span className={styles.pill}>{s.name}</span>
                  <p className={styles.title}>{s.title}</p>
                  <p className={styles.text}>{fillSite(s.text, site)}</p>
                </div>
                <Button
                  href='/book'
                  text='Book a session'
                  variant='dark'
                  className={styles.cardButton}
                />
              </div>
            </div>

            <ul className={styles.thumbs}>
              {SLIDES.map((sl, i) => (
                <li key={sl.image}>
                  <button
                    type='button'
                    className={`${styles.thumb} ${i === index ? styles.thumbOn : ""}`}
                    aria-pressed={i === index}
                    aria-label={`Show ${sl.name}`}
                    onClick={() => setIndex(i)}
                  >
                    <span className={styles.thumbImg}>
                      <Image
                        src={sl.image}
                        alt=''
                        fill
                        sizes='60px'
                        style={{
                          objectFit: "cover",
                          objectPosition: `center ${sl.focus}`,
                        }}
                      />
                    </span>
                    <span className={styles.thumbText}>
                      <span className={styles.thumbName}>{sl.name}</span>
                      <span className={styles.thumbShort}>{sl.short}</span>
                    </span>
                  </button>
                </li>
              ))}
              <li className={styles.count} aria-hidden='true'>
                {index + 1} of {SLIDES.length}
              </li>
            </ul>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
