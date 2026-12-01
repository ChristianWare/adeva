import Image from "next/image";
import Link from "next/link";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import { servicePath, type ServicePage } from "@/lib/servicePages";
import styles from "./Related.module.css";

type Props = { id: string; number: string; services: ServicePage[] };

/** Three other services, each a photo card linking to its page. */
export default function Related({ id, number, services }: Props) {
  return (
    <section id={id} className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text={`(${number}) More services`} />
              <h2 className={styles.heading}>
                More ways to{" "}
                <span className={styles.soft}>work with Dionna.</span>
              </h2>
            </div>
            <Link href='/services' className={styles.all}>
              All services →
            </Link>
          </header>

          <ul className={styles.cards}>
            {services.map((s) => (
              <li key={s.id}>
                <Link href={servicePath(s)} className={styles.card}>
                  <span className={styles.media}>
                    <Image
                      src={s.image}
                      alt=''
                      fill
                      sizes='(max-width: 568px) 100vw, (max-width: 968px) 50vw, 33vw'
                      className={styles.image}
                      style={{ objectPosition: `center ${s.focus}` }}
                    />
                    <span className={styles.badge}>{s.tag}</span>
                  </span>
                  <span className={styles.top}>
                    <span className={styles.name}>{s.title}</span>
                    <span className={styles.circle} aria-hidden='true'>
                      <Arrow className={styles.arrow} />
                    </span>
                  </span>
                  <span className={styles.text}>{s.tagline}</span>
                  <span className={styles.chips}>
                    {s.facts.slice(0, 3).map((f) => (
                      <span key={f.label} className={styles.chip}>
                        {f.value}
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </LayoutWrapper>
    </section>
  );
}
