import Link from "next/link";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import type { ServiceContent } from "@/lib/serviceContent";
import PageToc, { type TocItem } from "./PageToc";
import About from "./About";
import styles from "./Overview.module.css";
import { linkFor } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

type Props = {
  id: string;
  content: ServiceContent;
  toc: TocItem[];
  /** Section numbers, e.g. "01". */
  numbers: { overview: string; about?: string; goodFor?: string };
  /** "Results are based on each individual", for the session pages. */
  showNote: boolean;
};

/** "On this page" on the left; the overview, Dionna's longer write-up
 *  where a service has one, the "Good for" cards and the two fit boxes on
 *  the right. */
export default async function Overview({
  id,
  content: c,
  toc,
  numbers,
  showNote,
}: Props) {
  const site = await getSite();
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.grid}>
          <aside className={styles.side}>
            <div className={styles.sticky}>
              <PageToc items={toc} />
              <Button
                href={linkFor(c.cta.href, site)}
                text={c.cta.text}
                className={styles.tocButton}
              />
            </div>
          </aside>

          <div className={styles.main}>
            <div id={id} className={styles.block}>
              <SectionHeading text={`(${numbers.overview}) Overview`} />
              <p className={styles.overview}>{c.overview}</p>
              {showNote && (
                <p className={styles.note}>
                  Results are based on each individual.
                </p>
              )}
            </div>

            {c.about && numbers.about && (
              <div id='about' className={styles.block}>
                <SectionHeading text={`(${numbers.about}) ${c.about.label}`} />
                <About about={c.about} />
              </div>
            )}

            {c.goodFor && numbers.goodFor && (
              <div className={styles.block}>
                <SectionHeading text={`(${numbers.goodFor}) Good for`} />
                <ul className={styles.cards}>
                  {c.goodFor.map((g) => (
                    <li key={g.title} className={styles.card}>
                      <span className={styles.check} aria-hidden='true' />
                      <h3 className={styles.cardTitle}>{g.title}</h3>
                      <p className={styles.cardText}>{g.text}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {c.fit && (
              <div className={styles.fit}>
                <div className={styles.fitBox}>
                  <h3 className={styles.fitTitle}>A good fit if you…</h3>
                  <ul className={styles.fitList}>
                    {c.fit.good.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
                <div className={`${styles.fitBox} ${styles.fitOther}`}>
                  <h3 className={styles.fitTitle}>{c.fit.other.title}</h3>
                  <ul className={styles.fitList}>
                    {c.fit.other.items.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                  <Link href={site.sms} className={styles.fitLink}>
                    Not sure? Text Dionna →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
