import Image from "next/image";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import StepsNav from "./StepsNav";
import { STEPS } from "./steps";
import styles from "./FirstVisit.module.css";
import { hoursText } from "@/lib/hours";
import { getSite } from "@/lib/siteSettings";

const pad = (n: number) => String(n).padStart(2, "0");

export default async function FirstVisit() {
  const site = await getSite();
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text='Your first visit' />
              <h2>
                What to expect,
                <span className={styles.headingSoft}>start to finish.</span>
              </h2>
            </div>
            <p className={styles.blurb}>
              A first Biomagnetic session takes about 2 hours,{" "}
              {hoursText(site.hours)}, in a calm studio in Central Phoenix.
            </p>
          </header>

          <div className={styles.body}>
            <aside className={styles.tocCol}>
              <StepsNav />
            </aside>

            <ol className={styles.steps}>
              {STEPS.map((s, i) => (
                <li key={s.id} id={s.id} className={styles.step}>
                  <div className={styles.media}>
                    <Image
                      src={s.image}
                      alt={s.alt}
                      fill
                      sizes='(max-width: 568px) 100vw, (max-width: 968px) 50vw, 40vw'
                      className={styles.image}
                      style={{ objectPosition: `center ${s.focus}` }}
                    />
                    <span className={styles.grid} aria-hidden='true' />
                    <div
                      className={`${styles.card} ${
                        "cardAt" in s && s.cardAt === "top"
                          ? styles.cardHigh
                          : ""
                      }`}
                      aria-hidden='true'
                    >
                      <div className={styles.cardTop}>
                        <span className={styles.cardTitle}>{s.card.title}</span>
                        <span className={styles.cardCount}>
                          {pad(i + 1)} / {pad(STEPS.length)}
                        </span>
                      </div>
                      <ul className={styles.cardRows}>
                        {s.card.rows.map((r) => (
                          <li key={r} className={styles.cardRow}>
                            {r}
                            <span className={styles.check} />
                          </li>
                        ))}
                      </ul>
                      {s.card.note && (
                        <p className={styles.cardNote}>{s.card.note}</p>
                      )}
                    </div>
                  </div>

                  <div className={styles.text}>
                    <span className={styles.number}>{pad(i + 1)}</span>
                    <h3 className={`h4 ${styles.title}`}>{s.title}</h3>
                    <p>{s.text}</p>
                    <ul className={styles.points}>
                      {s.points.map((p) => (
                        <li key={p}>— {p}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
