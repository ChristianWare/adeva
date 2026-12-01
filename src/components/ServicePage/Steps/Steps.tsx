import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import type { ServiceContent } from "@/lib/serviceContent";
import styles from "./Steps.module.css";

type Props = {
  id: string;
  number: string;
  steps: NonNullable<ServiceContent["steps"]>;
  cta: ServiceContent["cta"];
};

/** A timeline on the dark panel: each step's name, a dot on the line, then
 *  what happens. */
export default function Steps({ id, number, steps, cta }: Props) {
  const [plain, soft] = steps.heading;
  return (
    <section id={id} className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <SectionHeading text={`(${number}) Your session`} variant='light' />
            <h2 className={styles.heading}>
              {plain} <span className={styles.soft}>{soft}</span>
            </h2>
          </header>

          <ol className={styles.list}>
            {steps.items.map((s) => (
              <li key={s.label} className={styles.item}>
                <span className={styles.label}>{s.label}</span>
                <span className={styles.line} aria-hidden='true' />
                <h3 className={styles.title}>{s.title}</h3>
                <p className={styles.text}>{s.text}</p>
              </li>
            ))}
          </ol>

          <Button
            href={cta.href}
            text={cta.text}
            variant='cream'
            className={styles.cta}
          />
        </div>
      </LayoutWrapper>
    </section>
  );
}
