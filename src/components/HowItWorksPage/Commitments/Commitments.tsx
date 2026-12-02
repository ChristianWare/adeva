import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Chat from "@/components/shared/icons/Chat/Chat";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Lock from "@/components/shared/icons/Lock/Lock";
import Together from "@/components/shared/icons/Together/Together";
import styles from "./Commitments.module.css";

const ITEMS = [
  {
    title: "Personal to you",
    text: "Every session starts with your goals and what you're feeling.",
    Icon: Chat,
  },
  {
    title: "Gentle & non-invasive",
    text: "You stay fully clothed, and everything goes at your pace.",
    Icon: Leaf,
  },
  {
    title: "Private",
    text: "Your intake form and health details stay between you and Dionna.",
    Icon: Lock,
  },
  {
    title: "Alongside your doctor",
    text: "Wellness support that works with your medical care, not in place of it.",
    Icon: Together,
  },
];

export default function Commitments() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <SectionHeading text='My promise' variant='light' />
            <h2 className={`h3 ${styles.heading}`}>
              What you can count on, every visit
            </h2>
            <p className={styles.lead}>
              From your first message to every session after, this is how Dionna
              works with every client.
            </p>
          </header>

          <ul className={styles.list}>
            {ITEMS.map(({ title, text, Icon }) => (
              <li key={title} className={styles.item}>
                <span className={styles.icon} aria-hidden='true'>
                  <Icon />
                </span>
                <h3 className={styles.title}>{title}</h3>
                <p className={styles.text}>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </LayoutWrapper>
    </section>
  );
}
