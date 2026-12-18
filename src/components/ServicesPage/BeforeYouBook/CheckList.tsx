"use client";

import Link from "next/link";
import { useId, useState } from "react";
import Baby from "@/components/shared/icons/Baby/Baby";
import Chat from "@/components/shared/icons/Chat/Chat";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";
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
    body: <AskFirst />,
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

/** One item is always open; the first starts open. Every answer is as tall
 *  as the longest one, so the list (and the photo beside it, which matches
 *  its height) stays the same size whichever item is open. */
/** "Text Dionna", with her current number. */
function AskFirst() {
  const site = useSite();
  return (
    <>
      Not sure if a session is right for you?{" "}
      <Link href={site.sms} className={styles.link}>
        Text Dionna at {site.phone}
      </Link>{" "}
      before you book.
    </>
  );
}

export default function CheckList() {
  const [open, setOpen] = useState(0);
  const base = useId();

  return (
    <ul className={styles.list}>
      {ITEMS.map(({ title, Icon }, i) => {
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
                onClick={() => setOpen(i)}
              >
                <span className={styles.icon}>
                  <Icon />
                </span>
                {title}
              </button>
            </h3>
            <div id={id} className={styles.answerWrap} inert={!isOpen}>
              <div className={styles.answer}>
                {/* All answers share one cell; only this item's shows. The
                    hidden ones just hold the height of the longest. */}
                <div className={styles.stack}>
                  {ITEMS.map((other, j) => (
                    <p
                      key={other.title}
                      className={j === i ? undefined : styles.ghost}
                      aria-hidden={j === i ? undefined : true}
                    >
                      {other.body}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
