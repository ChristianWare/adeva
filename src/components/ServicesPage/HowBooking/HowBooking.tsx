import Image from "next/image";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import styles from "./HowBooking.module.css";
import { fillSite } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

/** From the services copy doc, "How booking works". */
const STEPS = [
  {
    title: "Pick a session and a time",
    text: "Book online any time. Sessions are {hours}, booked at least {notice} ahead.",
  },
  {
    title: "Pay a small deposit",
    text: "It holds your spot and goes toward your session. First-time clients also fill out a short intake and consent form.",
  },
  {
    title: "Get your confirmation",
    text: "It has the full studio address and parking directions (or your Zoom link), plus reminders before your visit.",
  },
  {
    title: "Pay the rest at your visit",
    text: "By card, cash, Zelle or HSA/FSA card.",
  },
];

export default async function HowBooking() {
  const site = await getSite();
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.grid}>
          <div className={styles.media}>
            <Image
              src='/images/d10.jpg'
              alt='Dionna smiling at the open door of her studio'
              fill
              sizes='(max-width: 768px) 100vw, 46vw'
              className={styles.image}
            />
          </div>

          <div className={styles.content}>
            <div className={styles.titleBlock}>
              <SectionHeading text='Booking' variant='light' />
              <h2 className={styles.heading}>Simple from start to finish.</h2>
            </div>

            <div className={styles.bottom}>
              <ol className={styles.steps}>
                {STEPS.map((s) => (
                  <li key={s.title} className={styles.step}>
                    <span className={styles.circle} aria-hidden='true'>
                      <Arrow className={styles.arrow} />
                    </span>
                    <div className={styles.copy}>
                      <h3 className={styles.title}>{s.title}</h3>
                      <p className={styles.text}>{fillSite(s.text, site)}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <p className={styles.note}>
                <strong>Need a different time?</strong> Reschedule yourself up
                to 24 hours ahead and your deposit carries over. Within 24
                hours, deposits and payments aren&apos;t refunded.
              </p>
            </div>
          </div>
        </div>
      </LayoutWrapper>
    </section>
  );
}
