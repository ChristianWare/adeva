"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { EventPhoto } from "@/lib/events";
import styles from "./NextEvent.module.css";

const EVERY_MS = 4500;

/** Photos that cross-fade on their own; pauses on hover and for reduced
 *  motion, and the dots pick a photo. */
export default function EventCarousel({ photos }: { photos: EventPhoto[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || photos.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % photos.length),
      EVERY_MS,
    );
    return () => window.clearInterval(id);
  }, [paused, photos.length]);

  return (
    <div
      className={styles.media}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {photos.map((p, i) => (
        <Image
          key={p.src}
          src={p.src}
          alt={i === index ? p.alt : ""}
          aria-hidden={i !== index || undefined}
          fill
          sizes='(max-width: 768px) 100vw, 360px'
          className={`${styles.photo} ${i === index ? styles.photoOn : ""}`}
        />
      ))}
      {photos.length > 1 && (
        <div className={styles.dots}>
          {photos.map((p, i) => (
            <button
              key={p.src}
              type='button'
              className={`${styles.dot} ${i === index ? styles.dotOn : ""}`}
              aria-label={`Show photo ${i + 1} of ${photos.length}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
