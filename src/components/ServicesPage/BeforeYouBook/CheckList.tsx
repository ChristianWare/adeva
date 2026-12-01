"use client";

import Link from "next/link";
import { useId, useState } from "react";
import Baby from "@/components/shared/icons/Baby/Baby";
import Chat from "@/components/shared/icons/Chat/Chat";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import { CONTACT } from "@/lib/contact";
import styles from "./BeforeYouBook.module.css";

/** From the services copy doc, "Who shouldn't book". */
const ITEMS = [
  {
    title: "Implanted electronic devices",
    Icon: Magnet,
    body: (
      <>
        Biomagnetic sessions aren&apos;t suitable for anyone with an implanted
        electronic medical device, such as a pacemaker, ICD, insulin pump or
        nerve stimulator.
      </>
    ),
  },
  {
    title: "Pregnancy",
    Icon: Baby,
    body: <>Biomagnetic sessions aren&apos;t offered during pregnancy.</>,
  },
  {
    title: "Not sure? Ask first",
    Icon: Chat,
    body: (
      <>
        Not sure if a session is right for you?{" "}
        <Link href={CONTACT.sms} className={styles.link}>
          Text Dionna at {CONTACT.phoneDisplay}
        </Link>{" "}
        before you book.
      </>
    ),
  },
  {
    title: "Wellness, alongside your doctor",
    Icon: Leaf,
    body: (
      <>
        These are wellness practices, not medical care, and they don&apos;t take
        the place of your doctor. Results are based on each individual. Please
        keep working with your doctor.
      </>
    ),
  },
];

/** One item open at a time; the first starts open. */
export default function CheckList() {
  const [open, setOpen] = useState<number | null>(0);
  const base = useId();

  return (
    <ul className={styles.list}>
      {ITEMS.map(({ title, Icon, body }, i) => {
        const isOpen = open === i;
        const id = `${base}-${i}`;
        return (
          <li
            key={title}
            className={`${styles.item} ${isOpen ? styles.open : ""}`}
          >
            <h3 className={styles.qWrap}>
              <button
                type='button'
                className={styles.question}
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : i)}
              >
                <span className={styles.icon}>
                  <Icon />
                </span>
                {title}
              </button>
            </h3>
            <div id={id} className={styles.answerWrap} inert={!isOpen}>
              <p className={styles.answer}>{body}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
