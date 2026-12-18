import Image from "next/image";
import Link from "next/link";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Phone from "@/components/shared/icons/Phone/Phone";
import { FAQS } from "@/lib/faqs";
import FaqList from "./FaqList";
import styles from "./Faq.module.css";
import { getSite } from "@/lib/siteSettings";
import { fillSite } from "@/lib/siteInfo";

type FaqItem = { q: string; a: string };

/** `items` defaults to the home page questions; the Services page passes
 *  its own. */
export default async function Faq({
  items: written = FAQS,
}: {
  items?: FaqItem[];
}) {
  const site = await getSite();
  // Answers can mention her hours or details: filled in from Settings.
  const items = written.map((f) => ({ ...f, a: fillSite(f.a, site) }));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <section className={styles.section}>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LayoutWrapper>
        <div className={styles.grid}>
          <div className={styles.left}>
            <div className={styles.titleBlock}>
              <SectionHeading text='FAQs' />
              <h2 className={` h4 ${styles.heading}`}>Frequently asked questions</h2>
            </div>

            <div className={styles.help}>
              <Image
                src='/images/d13.jpg'
                alt=''
                fill
                sizes='(max-width: 968px) 100vw, 45vw'
                className={styles.helpImage}
              />
              <span className={styles.helpShade} aria-hidden='true' />
              <div className={styles.helpText}>
                <p className={styles.helpTitle}>Still have questions?</p>
                <p className={styles.helpBody}>
                  Text Dionna and she&apos;ll get back to you personally.
                </p>
              </div>
              <Link href={site.sms} className={styles.helpButton}>
                <span className={styles.helpIcon}>
                  <Phone />
                </span>
                Text Dionna
              </Link>
            </div>
          </div>

          <FaqList items={items} />
        </div>
      </LayoutWrapper>
    </section>
  );
}
