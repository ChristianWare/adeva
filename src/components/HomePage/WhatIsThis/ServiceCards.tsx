"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import { serviceHref } from "@/lib/serviceLinks";
import styles from "./ServiceCards.module.css";

const CARDS = [
  {
    title: "Biomagnetic Adjustment Therapy",
    tags: "Magnets · Balance · Root cause",
    href: serviceHref("biomagnetic"),
    image: "/images/biomagnetic-session.jpg",
    focus: "50%",
    alt: "Dionna placing small magnets on a smiling boy lying on the session table",
    about:
      "You rest comfortably on the table while therapeutic-grade magnets are placed on your body. The practice uses their north polarity to support your body's natural balance, down to the cellular level. Clients come looking for support with inflammation, pain, stress, and the balance of their hormones and emotions, and to find the root of what they're feeling. Many also use it to stay well.",
  },
  {
    title: "Fascia Maneuvers",
    tags: "Movement · Breath · Release",
    href: serviceHref("fascia"),
    image: "/images/fascia-standing.jpg",
    focus: "45%",
    alt: "Dionna's hand on a client's back as they stand together, guiding a fascia maneuver",
    about:
      "Human Garage Fascia Maneuvers are slow, gentle movements that help your body let go of tension, pain and the stress and emotion it's been holding. It takes a few simple movements and six breaths, and many people feel the difference in a single session. One-on-one at the studio or on Zoom, or in group classes across the Valley.",
  },
  {
    title: "Emotional Release",
    tags: "Essential oils · Bach flowers",
    href: serviceHref("emotional-release"),
    image: "/images/other2.jpg",
    focus: "48%",
    alt: "A woman resting while a practitioner cradles her head",
    about:
      "A quiet, supported space to let go of what your body has been holding onto. Dionna works with essential oils or Bach flower remedies to help release stored stress, tension and emotion, at a pace that feels safe for you. It's wellness support that can sit alongside counseling or therapy, not replace it.",
  },
];

type Card = (typeof CARDS)[number];

function FlipCard({ card, index }: { card: Card; index: number }) {
  // Hover flips it with a mouse; a tap or a key press pins it flipped.
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const flipped = hovered || pinned;
  const number = `(${String(index + 1).padStart(2, "0")})`;

  return (
    <li
      className={`${styles.item} ${flipped ? styles.flipped : ""}`}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        setHovered(false);
        setPinned(false);
      }}
    >
      <div className={styles.flipper}>
        {/* Front: photo, number, title and tags. */}
        <div className={`${styles.face} ${styles.front}`} inert={flipped}>
          <Image
            src={card.image}
            alt={card.alt}
            fill
            sizes='(max-width: 968px) 100vw, 33vw'
            className={styles.image}
            style={{ objectPosition: `center ${card.focus}` }}
          />
          <span className={styles.shade} aria-hidden='true' />
          <span className={styles.number}>{number}</span>
          <span className={styles.bottom}>
            <span className={styles.copy}>
              <span className={styles.title}>{card.title}</span>
              <span className={styles.tags}>{card.tags}</span>
            </span>
            <span className={styles.circle} aria-hidden='true'>
              <Arrow className={styles.arrow} />
            </span>
          </span>
          <button
            type='button'
            className={styles.flipButton}
            aria-label={`About ${card.title}`}
            onClick={() => setPinned(true)}
          />
        </div>

        {/* Back: the same photo, blurred, under a frosted panel. */}
        <div className={`${styles.face} ${styles.back}`} inert={!flipped}>
          <Image
            src={card.image}
            alt=''
            fill
            sizes='(max-width: 968px) 100vw, 33vw'
            className={styles.backImage}
            style={{ objectPosition: `center ${card.focus}` }}
          />
          <button
            type='button'
            className={styles.flipButton}
            aria-label={`Back to ${card.title}`}
            onClick={() => setPinned(false)}
          />
          <div className={styles.panel}>
            <span className={styles.panelTop}>
              <span className={styles.panelNumber}>{number}</span>
              <span className={styles.panelTitle}>{card.title}</span>
            </span>
            <p className={styles.about}>{card.about}</p>
            <Link href={card.href} className={styles.more}>
              Learn more
              <span className={styles.moreCircle} aria-hidden='true'>
                <Arrow className={styles.moreArrow} />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function ServiceCards() {
  return (
    <ul className={styles.cards} data-track=''>
      {CARDS.map((c, i) => (
        <FlipCard key={c.title} card={c} index={i} />
      ))}
    </ul>
  );
}
