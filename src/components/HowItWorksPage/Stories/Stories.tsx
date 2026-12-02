import Image from "next/image";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import StoriesGrid from "./StoriesGrid";
import styles from "./Stories.module.css";

/** Client words beside a large photo. The quotes are sentences taken as
 *  written from testimonials in src/lib/testimonials.ts. */
export default function Stories() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <SectionHeading text='Kind words' />
            <h2 className={`h3 ${styles.heading}`}>
              Real stories, in their own words
            </h2>
          </header>

          <StoriesGrid>
            <div className={`${styles.col} ${styles.left}`}>
              <figure className={`${styles.card} ${styles.quoteCard}`}>
                <blockquote className={styles.quote}>
                  &ldquo;I leave feeling calmer, lighter, and like I&apos;ve
                  released so much of what I was holding onto.&rdquo;
                </blockquote>
                <figcaption className={styles.name}>
                  E.S. · Biomagnetic Adjustment Therapy
                </figcaption>
              </figure>
              <div className={`${styles.card} ${styles.small}`}>
                <span className={styles.badge} aria-hidden='true'>
                  <Lotus />
                </span>
                <span>
                  <span className={styles.smallTitle}>Since 2020</span>
                  <span className={styles.smallText}>
                    Clients in Central Phoenix
                  </span>
                </span>
              </div>
            </div>

            <div className={styles.media}>
              <Image
                src='/images/lady.jpg'
                alt='Dionna sitting on the green sofa in her studio'
                fill
                sizes='(max-width: 968px) 100vw, 50vw'
                className={styles.image}
              />
            </div>

            <div className={`${styles.col} ${styles.right}`}>
              <div className={`${styles.card} ${styles.small}`}>
                <span className={styles.smallText}>As heard on</span>
                <span className={styles.smallTitle}>
                  Your Body Is Tired of Holding It All
                </span>
              </div>
              <figure className={`${styles.card} ${styles.quoteCard}`}>
                <span className={styles.thumb}>
                  <Image
                    src='/images/oils.jpg'
                    alt=''
                    fill
                    sizes='120px'
                    className={styles.image}
                  />
                </span>
                <blockquote className={styles.quote}>
                  &ldquo;Dionna is compassionate and generous with her knowledge
                  when it comes to fascia release and herbal remedies.&rdquo;
                </blockquote>
                <figcaption className={styles.name}>
                  K.M. · Biomagnetic, fascia and herbal support
                </figcaption>
              </figure>
            </div>
          </StoriesGrid>

          <p className={styles.note}>Results are based on each individual.</p>
        </div>
      </LayoutWrapper>
    </section>
  );
}
