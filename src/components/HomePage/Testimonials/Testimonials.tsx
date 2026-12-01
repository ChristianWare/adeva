import Image from "next/image";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import { TESTIMONIALS } from "@/lib/testimonials";
import TestimonialTrack from "./TestimonialTrack";
import styles from "./Testimonials.module.css";

export default function Testimonials() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.panel}>
          <div className={styles.grid}>
            <div className={styles.main}>
              <SectionHeading text='Kind words' />
              <TestimonialTrack items={TESTIMONIALS}>
                <h2 className={styles.heading}>What clients say</h2>
                <p className={styles.lead}>
                  In their own words. Results are based on each individual.
                </p>
              </TestimonialTrack>
            </div>

            <div className={styles.media}>
              <Image
                src='/images/d1.jpg'
                alt='Dionna in her studio in Central Phoenix'
                fill
                sizes='(max-width: 768px) 100vw, 30vw'
                className={styles.image}
              />
              <span className={styles.shade} aria-hidden='true' />
              <div className={styles.badge}>
                <Lotus className={styles.badgeLotus} />
                <span className={styles.badgeBig}>Since 2020</span>
                <span className={styles.badgeSmall}>
                  Clients in Central Phoenix
                </span>
              </div>
            </div>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
