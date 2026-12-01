import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import ServiceList from "./ServiceList";
import styles from "./Services.module.css";

export default function Services() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <div className={styles.titleBlock}>
              <SectionHeading text='Services' />
              <h2 className={styles.heading}>Our services</h2>
            </div>
            <div className={styles.btnContainer}>
              <Button
                href='/services'
                text='View all'
                variant='dark'
                className={styles.viewAll}
              />
            </div>
          </header>
          <ServiceList />
          <div className={styles.btnContainerii}>
            <Button
              href='/services'
              text='View all'
              variant='dark'
              className={styles.viewAll}
            />
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
