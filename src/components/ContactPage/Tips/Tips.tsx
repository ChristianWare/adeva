import LayoutWrapper from "@/components/shared/LayoutWrapper";
import styles from "./Tips.module.css";
import { fillSite } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";

/** Three things to know, from Dionna's booking rules and her list. */
const TIPS = [
  {
    title: "Book a day ahead",
    text: "Sessions are booked at least {notice} ahead, {hours}.",
  },
  {
    title: "Come comfortable",
    text: "Wear comfortable cotton clothing and socks, arrive with dry hair, and skip the fragrance.",
  },
  {
    title: "24-hour rescheduling",
    text: "Need to move your visit? Reschedule up to 24 hours ahead and your deposit carries over.",
  },
];

export default async function Tips() {
  const site = await getSite();
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <ol className={styles.list}>
          {TIPS.map((t, i) => (
            <li key={t.title} className={styles.item}>
              <span className={styles.number}>
                {String(i + 1).padStart(2, "0")}
              </span>
              <h2 className={styles.title}>{t.title}</h2>
              <p className={styles.text}>{fillSite(t.text, site)}</p>
            </li>
          ))}
        </ol>
      </LayoutWrapper>
    </section>
  );
}
