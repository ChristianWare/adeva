// Dionna's story as a staircase of four frosted cards over a photo that
// stays fixed to the screen, like the Fonts & Footers timeline.

import Image from "next/image";
import Button from "@/components/shared/Button/Button";
// import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import styles from "./StoryTimeline.module.css";

const CHAPTERS = [
  {
    title: "Searching",
    label: "Where it started",
    text: "Living with trigeminal neuralgia, a nerve condition that causes sudden, intense pain in the face and jaw, sent me looking for answers beyond what I'd been offered.",
  },
  {
    title: "Finding it",
    label: "A different way",
    text: "That search led me to Biomagnetic Adjustment Therapy and fascia work. For the first time in a long time, I felt someone was looking at my whole body, not just my symptoms.",
  },
  {
    title: "Living with MS",
    label: "Caring for myself",
    text: "Later, I was diagnosed with Multiple Sclerosis. Today these practices, along with herbs and natural remedies, are part of how I care for my body.",
  },
  {
    title: "Since 2020",
    label: "Sharing it",
    text: "I began working with clients in 2020. Today I'm a Certified Herbalist, a Biomagnetic practitioner and instructor, and certified in Emotional Trauma Release.",
  },
];

export default function StoryTimeline() {
  return (
    <section id='story' className={styles.section}>
      {/* <LayoutWrapper> */}
        <div className={styles.panel}>
          {/* The photo stays put while the page scrolls over it. */}
          <div className={styles.bg} aria-hidden='true'>
            <Image
              src='/images/d17.jpg'
              alt=''
              fill
              sizes='100vw'
              // Lazy loading never fires for a fixed layer behind a clip,
              // so load it straight away.
              loading='eager'
              className={styles.bgImg}
            />
          </div>

          <div className={styles.content}>
            <div className={styles.top}>
              <div className={styles.topLeft}>
                <SectionHeading text='My story' variant='light' />
                <h2 className={styles.heading}>
                  I found this work when I needed it most
                </h2>
                <p className={styles.copy}>
                  My path to this work started with my own body. Here&apos;s how
                  it unfolded, and why I believe so deeply in listening to it.
                </p>
              </div>
              <Button href='/book' text='Book a session' variant='cream' />
            </div>

            <div className={styles.bottom}>
              <ol className={styles.steps}>
                {CHAPTERS.map((c, i) => (
                  <li key={c.title} className={styles.card}>
                    <div className={styles.cardLeft}>
                      <span className={styles.number}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <h3 className={styles.title}>{c.title}</h3>
                    </div>
                    <div className={styles.cardRight}>
                      <span className={styles.cardLabel}>{c.label}</span>
                      <p className={styles.desc}>{c.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className={styles.note}>
                My experience is my own. Every body is different, and results
                are based on each individual.
              </p>
            </div>
          </div>
        </div>
      {/* </LayoutWrapper> */}
    </section>
  );
}
