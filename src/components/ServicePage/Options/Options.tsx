import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import { BOOK_HREF } from "@/lib/booking";
import type { ServiceContent } from "@/lib/serviceContent";
import styles from "./Options.module.css";

type Props = {
  id: string;
  number: string;
  options: NonNullable<ServiceContent["options"]>;
};

/** The session choices, laid out like a pricing table, with the length
 *  where a price would be: prices show at checkout. */
export default function Options({ id, number, options }: Props) {
  return (
    <section id={id} className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text={`(${number}) Sessions`} />
              <h2 className={styles.heading}>
                Choose your <span className={styles.soft}>session.</span>
              </h2>
            </div>
            <p className={styles.blurb}>
              Prices show when you book. A small deposit holds your spot and
              goes toward your session.
            </p>
          </header>

          <ul
            className={styles.cards}
            style={{ "--n": options.length } as React.CSSProperties}
          >
            {options.map((o) => {
              const cta = o.cta ?? { text: "Book now", href: BOOK_HREF };
              return (
                <li
                  key={o.name}
                  className={`${styles.card} ${o.featured ? styles.featured : ""}`}
                >
                  <h3 className={styles.name}>{o.name}</h3>
                  <p className={styles.sub}>{o.sub}</p>
                  <p className={styles.value}>
                    {o.prefix && (
                      <span className={styles.prefix}>{o.prefix}</span>
                    )}
                    {o.value}
                  </p>
                  <ul className={styles.checks}>
                    {o.checks.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                  <Button
                    href={cta.href}
                    text={cta.text}
                    variant={o.featured ? "cream" : "outline"}
                    className={styles.button}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      </LayoutWrapper>
    </section>
  );
}
