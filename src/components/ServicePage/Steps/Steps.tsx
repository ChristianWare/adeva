import Image from "next/image";
import Button from "@/components/shared/Button/Button";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import type { ServiceContent } from "@/lib/serviceContent";
import styles from "./Steps.module.css";
import { linkFor } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

type Props = {
  id: string;
  number: string;
  steps: NonNullable<ServiceContent["steps"]>;
  cta: ServiceContent["cta"];
  /** The hero photo, so each service page has its own background. */
  image: string;
  focus: string;
};

/** The session, step by step, built like the About page's Story Timeline:
 *  a staircase of frosted cards over a photo that stays fixed to the
 *  screen. */
export default async function Steps({
  id,
  number,
  steps,
  cta,
  image,
  focus,
}: Props) {
  const site = await getSite();
  const [plain, soft] = steps.heading;
  const count = steps.items.length;

  return (
    <section id={id} className={styles.section}>
      <div className={styles.panel}>
        {/* The photo stays put while the page scrolls over it. */}
        <div className={styles.bg} aria-hidden='true'>
          <Image
            src={image}
            alt=''
            fill
            sizes='100vw'
            // Lazy loading never fires for a fixed layer behind a clip,
            // so load it straight away.
            loading='eager'
            className={styles.bgImg}
            style={{ objectPosition: `center ${focus}` }}
          />
        </div>

        <div className={styles.content}>
          <div className={styles.top}>
            <div className={styles.topLeft}>
              <SectionHeading
                text={`(${number}) Your session`}
                variant='light'
              />
              <h2 className={styles.heading}>
                {plain} {soft}
              </h2>
            </div>
            <Button
              href={linkFor(cta.href, site)}
              text={cta.text}
              variant='cream'
            />
          </div>

          <div className={styles.bottom}>
            {/* One more column than there are steps: each card spans three
                columns (the last one two) and starts one column to the
                right of the card above it. */}
            <ol
              className={styles.steps}
              style={{ "--cols": count + 1 } as React.CSSProperties}
            >
              {steps.items.map((s, i) => (
                <li
                  key={s.label}
                  className={styles.card}
                  style={
                    {
                      "--start": i + 1,
                      "--span": Math.min(3, count + 1 - i),
                    } as React.CSSProperties
                  }
                >
                  <div className={styles.cardLeft}>
                    <span className={styles.number}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className={styles.title}>{s.label}</h3>
                  </div>
                  <div className={styles.cardRight}>
                    <span className={styles.cardLabel}>{s.title}</span>
                    <p className={styles.desc}>{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className={styles.note}>
              Every body is different, and results are based on each individual.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
