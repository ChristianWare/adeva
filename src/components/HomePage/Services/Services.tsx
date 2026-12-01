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
              <SectionHeading text='Sessions' />
              <h2 className={styles.heading}>Find the session that fits you</h2>
            </div>
            <Button
              href='/services'
              text='View all'
              variant='dark'
              className={styles.viewAll}
            />
          </header>
          <ServiceList />
        </div>
      </LayoutWrapper>
    </section>
  );
}
