import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Breath from "@/components/shared/icons/Breath/Breath";
import Chat from "@/components/shared/icons/Chat/Chat";
import Roots from "@/components/shared/icons/Roots/Roots";
import Together from "@/components/shared/icons/Together/Together";
import PinnedRow from "@/components/shared/PinnedRow/PinnedRow";
import styles from "./HowIWork.module.css";

type Card = {
  title: string;
  text: string;
  Icon: React.ComponentType<{ className?: string }>;
  /** The inner panel: label and value rows, or a ticked list. */
  panel: { rows: [string, string][] } | { checks: string[] };
};

/** Every panel line comes from the site plan and the services copy: the
 *  intake form, compatibility testing and the doctor note. */
const CARDS: Card[] = [
  {
    title: "I start with you",
    text: "Every first visit begins with your goals, your history and what you're feeling.",
    Icon: Chat,
    panel: {
      rows: [
        ["Your goals", "Up to three"],
        ["Health history", "Intake form"],
        ["How you feel", "In your words"],
        ["First session", "About 2 hours"],
      ],
    },
  },
  {
    title: "Looking for the root",
    text: "Not one symptom, but what's supporting your body and what's working against it.",
    Icon: Roots,
    panel: {
      rows: [
        ["Foods & drinks", "Tested"],
        ["Supplements", "Tested"],
        ["Body products", "Tested"],
        ["Bring up to", "10 items"],
      ],
    },
  },
  {
    title: "Nothing forced",
    text: "Magnets, slow movement, breath, oils and flowers, at your pace.",
    Icon: Breath,
    panel: {
      checks: [
        "Therapeutic-grade magnets",
        "Slow movement & breath",
        "Essential oils",
        "Bach flower remedies",
      ],
    },
  },
  {
    title: "Alongside your doctor",
    text: "Wellness support, not medical care. Keep working with your doctor.",
    Icon: Together,
    panel: {
      rows: [
        ["Wellness support", "Yes"],
        ["Medical care", "No"],
        ["Medication", "Ask your doctor"],
        ["Results", "Each individual"],
      ],
    },
  },
];

/** On the home page (`swipe`), phones hold the header and cards in place
 *  while scrolling slides the cards sideways. The About page lists them. */
function Hold({ on, children }: { on: boolean; children: React.ReactNode }) {
  return on ? <PinnedRow>{children}</PinnedRow> : <>{children}</>;
}

/** `swipe` turns the cards into a sideways row on phones (the home page). */
export default function HowIWork({ swipe = false }: { swipe?: boolean }) {
  return (
    <section className={`${styles.section} ${swipe ? styles.swipe : ""}`}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <Hold on={swipe}>
            <header className={styles.header}>
              <SectionHeading text='My approach' />
              <h2 className={styles.heading}>How I work</h2>
            </header>

            <ul className={styles.cards} data-track=''>
              {CARDS.map(({ title, text, Icon, panel }, i) => (
                <li key={title} className={styles.card}>
                  <div className={styles.top}>
                    <span className={styles.number}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Icon className={styles.icon} />
                  </div>

                  <div className={styles.copy}>
                    <h3 className={styles.title}>{title}</h3>
                    <p className={styles.text}>{text}</p>
                  </div>

                  <div className={styles.panel}>
                    {"rows" in panel ? (
                      <dl className={styles.rows}>
                        {panel.rows.map(([label, value]) => (
                          <div key={label} className={styles.row}>
                            <dt>{label}</dt>
                            <dd>{value}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <ul className={styles.checks}>
                        {panel.checks.map((c) => (
                          <li key={c}>
                            <span className={styles.tick} aria-hidden='true' />
                            {c}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </Hold>

          <p className={styles.note}>Results are based on each individual.</p>
        </div>
      </LayoutWrapper>
    </section>
  );
}
