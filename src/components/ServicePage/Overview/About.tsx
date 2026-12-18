import Button from "@/components/shared/Button/Button";
import type { AboutSection, ServiceContent } from "@/lib/serviceContent";
import styles from "./Overview.module.css";
import { linkFor } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

type About = NonNullable<ServiceContent["about"]>;

function Part({ part }: { part: AboutSection }) {
  return (
    <>
      <h3 className={styles.aboutHeading}>{part.heading}</h3>
      {part.lead && <p className={styles.aboutLead}>{part.lead}</p>}
      {part.paragraphs?.map((p) => (
        <p key={p} className={styles.aboutText}>
          {p}
        </p>
      ))}
      {part.list && (
        <>
          {part.listIntro && (
            <p className={styles.aboutText}>{part.listIntro}</p>
          )}
          <ul className={styles.aboutList}>
            {part.list.map((item) => (
              <li key={item}>
                <span className={styles.check} aria-hidden='true' />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      {part.after?.map((p) => (
        <p key={p} className={styles.aboutText}>
          {p}
        </p>
      ))}
      {part.strong?.map((p) => (
        <p key={p} className={styles.aboutStrong}>
          {p}
        </p>
      ))}
    </>
  );
}

/** Dionna's longer write-up: a few parts with a heading each, then a
 *  closing card with the button and her disclaimer. */
export default async function About({ about }: { about: About }) {
  const site = await getSite();
  const { closing } = about;
  return (
    <div className={styles.about}>
      {about.sections.map((part) => (
        <div key={part.heading} className={styles.aboutPart}>
          <Part part={part} />
        </div>
      ))}
      <div className={`${styles.aboutPart} ${styles.aboutClosing}`}>
        <Part part={closing} />
        <Button
          href={linkFor(closing.cta.href, site)}
          text={closing.cta.text}
        />
        <p className={styles.aboutDisclaimer}>{closing.disclaimer}</p>
      </div>
    </div>
  );
}
