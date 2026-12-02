import Image from "next/image";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import { PREP, type ServiceContent } from "@/lib/serviceContent";
import styles from "./Prep.module.css";

type Props = {
  id: string;
  number: string;
  prep: NonNullable<ServiceContent["prep"]>;
  cta: ServiceContent["cta"];
};

/** Dionna's preparation list: a photo on the left, "Do" and "Avoid" on the
 *  right. */
export default function Prep({ id, number, prep, cta }: Props) {
  return (
    <section id={id} className={styles.section}>
      <LayoutWrapper>
        <div className={styles.grid}>
          <div className={styles.media}>
            <Image
              src={prep.image}
              alt={prep.alt}
              fill
              sizes='(max-width: 768px) 100vw, 45vw'
              className={styles.image}
            />
          </div>

          <div className={styles.content}>
            <SectionHeading
              text={`(${number}) Before you come`}
              variant='light'
            />
            <h2 className={`${styles.heading} h3`}>
              The day of your session.
            </h2>

            <div className={styles.boxes}>
              <div className={styles.box}>
                <h3 className={styles.boxTitle}>Do</h3>
                <ul className={styles.list}>
                  {PREP.do.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <div className={`${styles.box} ${styles.boxMuted}`}>
                <h3 className={styles.boxTitle}>Avoid</h3>
                <ul className={styles.list}>
                  {PREP.avoid.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>

            <p className={styles.note}>{prep.note}</p>

            <Button href={cta.href} text={cta.text} />
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
