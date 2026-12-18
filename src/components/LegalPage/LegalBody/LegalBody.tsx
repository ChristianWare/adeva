import Button from "@/components/shared/Button/Button";
import Chat from "@/components/shared/icons/Chat/Chat";
import type { LegalSection } from "@/lib/legal";
import LegalToc from "./LegalToc";
import styles from "./LegalBody.module.css";
import { fillSite } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

type Props = {
  sections: LegalSection[];
  /** The other legal page, linked under "On this page". */
  other: { href: string; text: string };
};

/** "On this page" on the left, numbered sections on the right. */
export default async function LegalBody({ sections, other }: Props) {
  const site = await getSite();
  return (
    <section className={styles.section}>
      <div className={styles.grid}>
        <aside className={styles.side}>
          <div className={styles.sticky}>
            <LegalToc
              items={sections.map((s) => ({ id: s.id, label: s.title }))}
            />
            <div className={styles.help}>
              <Chat className={styles.helpIcon} aria-hidden='true' />
              <p className={styles.helpTitle}>Not sure about something?</p>
              <p className={styles.helpText}>
                Text Dionna before you book. Texts only.
              </p>
              <a href={site.sms} className={styles.helpLink}>
                {site.phone}
              </a>
            </div>
            <Button href={other.href} text={other.text} variant='link' />
          </div>
        </aside>

        <div className={styles.main}>
          {sections.map((s, i) => (
            <article key={s.id} id={s.id} className={styles.block}>
              <p className={styles.num}>{String(i + 1).padStart(2, "0")}</p>
              <div className={styles.body}>
                <h2 className={`h4 ${styles.title}`}>{s.title}</h2>
                {s.blocks.map((b, j) =>
                  "p" in b ? (
                    <p key={j} className={styles.p}>
                      {fillSite(b.p, site)}
                    </p>
                  ) : "list" in b ? (
                    <ul key={j} className={styles.list}>
                      {b.list.map((li) => (
                        <li key={li}>{fillSite(li, site)}</li>
                      ))}
                    </ul>
                  ) : (
                    <p key={j} className={styles.note}>
                      {fillSite(b.note, site)}
                    </p>
                  ),
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
