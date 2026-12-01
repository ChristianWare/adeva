import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Breath from "@/components/shared/icons/Breath/Breath";
import Chat from "@/components/shared/icons/Chat/Chat";
import Roots from "@/components/shared/icons/Roots/Roots";
import Together from "@/components/shared/icons/Together/Together";
import styles from "./HowIWork.module.css";

const CARDS = [
  {
    title: "I start with you",
    text: "Every first visit begins with your goals, your history and what you're feeling.",
    Icon: Chat,
    tone: "dark",
  },
  {
    title: "Looking for the root",
    text: "Not one symptom, but what's supporting your body and what's working against it.",
    Icon: Roots,
    tone: "tan",
  },
  {
    title: "Nothing forced",
    text: "Magnets, slow movement, breath, oils and flowers, at your pace.",
    Icon: Breath,
    tone: "green",
  },
  {
    title: "Alongside your doctor",
    text: "Wellness support, not medical care. Keep working with your doctor.",
    Icon: Together,
    tone: "outline",
  },
] as const;

export default function HowIWork() {
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <SectionHeading text='My approach' />
            <h2 className={styles.heading}>How I work</h2>
          </header>

          <ul className={styles.cards}>
            {CARDS.map(({ title, text, Icon, tone }) => (
              <li key={title} className={`${styles.card} ${styles[tone]}`}>
                <span className={styles.iconWrap}>
                  <Icon className={styles.icon} />
                </span>
                <div className={styles.copy}>
                  <h3 className={styles.title}>{title}</h3>
                  <p className={styles.text}>{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <p className={styles.note}>Results are based on each individual.</p>
        </div>
      </LayoutWrapper>
    </section>
  );
}
