import Image from "next/image";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import type { ServiceContent } from "@/lib/serviceContent";
import styles from "./Quote.module.css";

type Props = {
  id: string;
  number: string;
  testimonial: NonNullable<ServiceContent["testimonial"]>;
};

/** One client's words beside a photo. */
export default function Quote({ id, number, testimonial: t }: Props) {
  return (
    <section id={id} className={styles.section}>
      <LayoutWrapper>
        <div className={styles.grid}>
          <div className={styles.media}>
            <Image
              src={t.image}
              alt={t.alt}
              fill
              sizes='(max-width: 768px) 100vw, 45vw'
              className={styles.image}
            />
          </div>

          <figure className={styles.content}>
            <SectionHeading text={`(${number}) Kind words`} />
            <blockquote className={styles.quote}>
              <p>&ldquo;{t.quote.quote}&rdquo;</p>
            </blockquote>
            <figcaption className={styles.credit}>
              <span className={styles.badge} aria-hidden='true'>
                <Lotus />
              </span>
              <span>
                <span className={styles.name}>{t.quote.name}</span>
                <span className={styles.detail}>{t.quote.detail}</span>
              </span>
            </figcaption>
            <p className={styles.note}>Results are based on each individual.</p>
          </figure>
        </div>
      </LayoutWrapper>
    </section>
  );
}
