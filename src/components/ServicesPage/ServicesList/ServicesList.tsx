import Image from "next/image";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import { serviceHref, type ServiceId } from "@/lib/serviceLinks";
import ServicesNav from "./ServicesNav";
import { GROUPS, SERVICES } from "./services";
import styles from "./ServicesList.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

/** Every service in one place, built like the home page's First Visit:
 *  a sticky list on the left and a photo with details for each service. */
export default function ServicesList() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text='Services' />
              <h2>
                Find the session
                <span className={styles.headingSoft}>that fits you.</span>
              </h2>
            </div>
            <p className={styles.blurb}>
              Four main sessions, plus a few more ways to work with Dionna.
              Results are based on each individual.
            </p>
          </header>

          <div className={styles.body}>
            <aside className={styles.tocCol}>
              <ServicesNav />
            </aside>

            <div className={styles.groups}>
              {GROUPS.map((g) => (
                <div key={g.key} className={styles.group}>
                  {g.key === "also" && (
                    <div className={styles.groupHead}>
                      <p className={styles.groupLabel}>{g.label}</p>
                      <p className={styles.groupTitle}>
                        More ways to work with Dionna
                      </p>
                    </div>
                  )}

                  <ol
                    className={styles.steps}
                    start={SERVICES.findIndex((s) => s.group === g.key) + 1}
                  >
                    {SERVICES.map((s, i) =>
                      s.group === g.key ? (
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
                            <div className={styles.card} aria-hidden='true'>
                              <div className={styles.cardTop}>
                                <span className={styles.cardTitle}>
                                  {s.card.title}
                                </span>
                                <span className={styles.cardCount}>
                                  {pad(i + 1)} / {pad(SERVICES.length)}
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
                            <p className={styles.tagline}>{s.tagline}</p>
                            <p>{s.text}</p>
                            <ul className={styles.points}>
                              {s.points.map((p) => (
                                <li key={p}>— {p}</li>
                              ))}
                            </ul>
                            <div className={styles.actions}>
                              {s.buttons.map((b, bi) => (
                                <Button
                                  key={b.text}
                                  href={b.href}
                                  text={b.text}
                                  variant={bi === 0 ? "dark" : "link"}
                                  arrow={bi === 0}
                                />
                              ))}
                              <Button
                                href={serviceHref(s.id as ServiceId)}
                                text='Learn more'
                                variant='link'
                              />
                            </div>
                          </div>
                        </li>
                      ) : null,
                    )}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
