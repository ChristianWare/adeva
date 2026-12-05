import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import styles from "./LegalHero.module.css";

type Props = {
  title: string;
  lead: string;
  href: string;
  updated: string;
  facts: { label: string; value: string }[];
};

/** Same 2rem border and tan panel as the Book and Services heroes. */
export default function LegalHero({
  title,
  lead,
  href,
  updated,
  facts,
}: Props) {
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />
        <div className={styles.inner}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: title, href },
            ]}
          />
          <div className={styles.row}>
            <div>
              <p className={styles.updated}>Last updated {updated}</p>
              <h1 className={`h2 ${styles.heading}`}>{title}</h1>
              <p className={styles.lead}>{lead}</p>
            </div>
            <dl className={styles.facts}>
              {facts.map((f) => (
                <div key={f.label} className={styles.fact}>
                  <dt className={styles.factLabel}>{f.label}</dt>
                  <dd className={styles.factValue}>{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
