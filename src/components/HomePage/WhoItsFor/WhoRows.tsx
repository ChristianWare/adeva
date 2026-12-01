"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import { serviceHref } from "@/lib/serviceLinks";
import styles from "./WhoItsFor.module.css";

const ROWS = [
  {
    big: "Autoimmune",
    title: "Autoimmune challenges",
    text: "Gentle support for your body's balance, alongside your medical care.",
    href: serviceHref("biomagnetic"),
    image: "/images/d11.jpg",
  },
  {
    big: "Emotion",
    title: "Emotional trauma and stress",
    text: "For the stress and emotion that's settled into the body.",
    href: serviceHref("emotional-release"),
    image: "/images/d4.jpg",
  },
  {
    big: "Tension",
    title: "Ongoing pain, tension or inflammation",
    text: "Slow, gentle work that helps your body let go.",
    href: serviceHref("fascia"),
    image: "/images/d14.jpg",
  },
  {
    big: "Answers",
    title: "Symptoms without answers yet",
    text: "Looking for the root of what you're feeling.",
    href: serviceHref("biomagnetic"),
    image: "/images/d3.jpg",
  },
  {
    big: "4 weeks+",
    title: "Babies and children",
    text: "Gentle sessions from 4 weeks old, with a parent in the room.",
    href: serviceHref("babies-children"),
    image: "/images/d15.jpg",
  },
];

/** The rows; with a mouse, a tilted photo follows the cursor over them. */
export default function WhoRows() {
  const listRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState<number | null>(null);

  const move = (e: React.PointerEvent<HTMLUListElement>) => {
    if (e.pointerType !== "mouse" || !listRef.current) return;
    const r = listRef.current.getBoundingClientRect();
    listRef.current.style.setProperty("--x", `${e.clientX - r.left}px`);
    listRef.current.style.setProperty("--y", `${e.clientY - r.top}px`);
  };

  return (
    <ul
      ref={listRef}
      className={styles.rows}
      onPointerMove={move}
      onPointerLeave={() => setActive(null)}
    >
      {ROWS.map((row, i) => (
        <li
          key={row.big}
          className={styles.rowItem}
          style={{ "--i": i } as React.CSSProperties}
        >
          <Link
            href={row.href}
            className={styles.row}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            onFocus={() => setActive(null)}
          >
            <span className={styles.num}>{String(i + 1).padStart(2, "0")}</span>
            <span className={`${styles.big} h4`}>{row.big}</span>
            <span className={styles.copy}>
              <span className={styles.rowTitle}>{row.title}</span>
              <span className={styles.rowText}>{row.text}</span>
            </span>
            <span className={styles.circle} aria-hidden='true'>
              <Arrow className={styles.arrow} />
            </span>
          </Link>
        </li>
      ))}

      <li
        className={`${styles.float} ${active !== null ? styles.floatOn : ""}`}
        aria-hidden='true'
      >
        {ROWS.map((row, i) => (
          <Image
            key={row.image}
            src={row.image}
            alt=''
            fill
            sizes='200px'
            className={`${styles.floatImg} ${i === active ? styles.floatImgOn : ""}`}
          />
        ))}
      </li>
    </ul>
  );
}
