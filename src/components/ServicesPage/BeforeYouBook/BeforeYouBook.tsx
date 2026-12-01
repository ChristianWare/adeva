import Image from "next/image";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import CheckList from "./CheckList";
import styles from "./BeforeYouBook.module.css";

/** Who shouldn't book: the words and list on the left, a photo on the right
 *  as tall as they are. On smaller screens the photo sits between the
 *  heading and the list. */
export default function BeforeYouBook() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.grid}>
          <div className={styles.head}>
            <SectionHeading text='Before you book' />
            <h2 className={`h4 ${styles.heading}`}>
              Gentle for most people, but please check before you book.
            </h2>
          </div>

          <div className={styles.listCol}>
            <CheckList />
          </div>

          <div className={styles.media}>
            <Image
              src='/images/d16.jpg'
              alt='Dionna sitting on the green sofa in her studio'
              fill
              sizes='(max-width: 968px) 100vw, 48vw'
              className={styles.image}
            />
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
