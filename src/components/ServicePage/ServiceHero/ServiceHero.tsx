import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Button from "@/components/shared/Button/Button";
import Nav from "@/components/shared/Nav/Nav";
import { servicePath, type ServicePage } from "@/lib/servicePages";
import styles from "./ServiceHero.module.css";
import { linkFor, TEXT_DIONNA } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

/** The top of each service page: inside the same 2rem border as the
 *  Services hero, words on the left, a 5:6 photo on the right, and a row of
 *  facts underneath. */
export default async function ServiceHero({
  service: s,
}: {
  service: ServicePage;
}) {
  const site = await getSite();
  // The service's own buttons; one with no second option gets "Text Dionna"
  // beside it, unless it already opens a text.
  const [first, second] = s.buttons;
  const primary = { ...first, href: linkFor(first.href, site) };
  const secondary = second
    ? { ...second, href: linkFor(second.href, site) }
    : first.href === TEXT_DIONNA
      ? null
      : { text: "Text Dionna", href: site.sms };

  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />

        <div className={styles.inner}>
          <Breadcrumbs
            className={styles.crumbs}
            items={[
              { label: "Home", href: "/" },
              { label: "Services", href: "/services" },
              { label: s.title, href: servicePath(s) },
            ]}
          />

          <div className={styles.top}>
            <div className={styles.content}>
              <ul className={styles.tags}>
                <li className={styles.tag}>
                  {s.group === "main" ? "Main session" : "Also offered"}
                </li>
                <li className={`${styles.tag} ${styles.tagFilled}`}>{s.tag}</li>
              </ul>

              <h1 className={`h3 ${styles.heading}`}>{s.title}</h1>
              <p className={styles.tagline}>{s.tagline}</p>
              <p className={styles.lead}>{s.lead}</p>

              <div className={styles.actions}>
                <Button href={primary.href} text={primary.text} />
                {secondary && (
                  <Button
                    href={secondary.href}
                    text={secondary.text}
                    variant='outline'
                  />
                )}
              </div>
            </div>

            <div className={styles.media}>
              <Image
                src={s.image}
                alt={s.alt}
                fill
                preload
                sizes='(max-width: 968px) 100vw, 45vw'
                className={styles.image}
                style={{ objectPosition: `center ${s.focus}` }}
              />
              <div className={styles.card}>
                <span className={styles.cardLabel}>{s.highlight.label}</span>
                <span className={styles.cardValue}>{s.highlight.value}</span>
              </div>
            </div>
          </div>

          <dl className={styles.facts}>
            {s.facts.map((f) => (
              <div key={f.label} className={styles.fact}>
                <dt className={styles.factLabel}>{f.label}</dt>
                <dd className={styles.factValue}>{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
