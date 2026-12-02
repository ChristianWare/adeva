import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import Location from "@/components/shared/icons/Location/Location";
import { eventPath, type ListedEvent } from "@/lib/events";
import styles from "./EventHero.module.css";

/** Inside the same 2rem border as the other heroes: breadcrumbs, the
 *  title, a line of details, then a large photo with four smaller ones. */
export default function EventHero({ event: e }: { event: ListedEvent }) {
  // Always five photos; a shorter set repeats from the start.
  const photos = Array.from(
    { length: 5 },
    (_, i) => e.photos[i % e.photos.length],
  );
  const [main, ...small] = photos;

  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />
        <div className={styles.inner}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Events", href: "/events" },
              { label: e.title, href: eventPath(e) },
            ]}
          />

          {e.sample && <p className={styles.sample}>Sample event</p>}
          <h1 className={`h2 ${styles.heading}`}>{e.title}</h1>
          <p className={styles.meta}>
            <Location className={styles.metaIcon} />
            <span>
              {e.kindName} · {e.date} · {e.time} · {e.venue}
            </span>
          </p>

          <div className={styles.gallery}>
            <div className={`${styles.photo} ${styles.main}`}>
              <Image
                src={main.src}
                alt={main.alt}
                fill
                preload
                sizes='(max-width: 768px) 100vw, 50vw'
                className={styles.image}
              />
            </div>
            {small.map((p, i) => (
              <div key={i} className={`${styles.photo} ${styles.small}`}>
                <Image
                  src={p.src}
                  alt={p.alt}
                  fill
                  sizes='(max-width: 568px) 100vw, (max-width: 768px) 50vw, 25vw'
                  className={styles.image}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
