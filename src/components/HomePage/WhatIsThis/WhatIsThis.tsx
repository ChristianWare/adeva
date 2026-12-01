// import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import ServiceCards from "./ServiceCards";
import styles from "./WhatIsThis.module.css";

export default function WhatIsThis() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text='New to this work?' />
              {/* <h2 className={`h4 ${styles.heading}`}>
                Three gentle ways
                <span className={styles.headingSoft}>
                  to bring your body back into balance
                </span>
              </h2> */}
            </div>
            <div className={styles.aside}>
              <p className={styles.blurb}>
                Every session is personal. Dionna starts with what you&apos;re
                feeling, then chooses the approach that fits.
              </p>
              {/* <Button href='/services' text='All services' variant='link' /> */}
            </div>
          </header>
          <ServiceCards />
        </div>
      </LayoutWrapper>
    </section>
  );
}
