import Image from "next/image";
import Button from "@/components/shared/Button/Button";
import LayoutWrapper from "@/components/shared/LayoutWrapper";
import SectionHeading from "@/components/shared/SectionHeading/SectionHeading";
import Calendar from "@/components/shared/icons/Calendar/Calendar";
import Chat from "@/components/shared/icons/Chat/Chat";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import { BOOK_HREF } from "@/lib/booking";
import StepsList from "./StepsList";
import styles from "./Steps.module.css";
import { linkFor, TEXT_DIONNA } from "@/lib/siteInfo";
import { getSite } from "@/lib/siteSettings";
import { fillSite } from "@/lib/siteInfo";

/** From Dionna's booking rules, her session description and her list. */
const STEPS = [
  {
    tab: "Book",
    title: "Book your session",
    text: "Pick a session and a time online, any time. Sessions are {hours}, booked at least {notice} ahead. A small deposit holds your spot and goes toward your session.",
    checks: [
      "Choose your session (Fascia can be on Zoom)",
      "Pick a time that suits you",
      "Pay a small deposit by card",
    ],
    button: { text: "Book a session", href: BOOK_HREF },
    Icon: Calendar,
    image: "/images/d5.jpg",
    alt: "Dionna smiling in a leather chair in her studio",
    focus: "30%",
  },
  {
    tab: "Prepare",
    title: "Get ready for your visit",
    text: "First time? You'll fill out a short intake and consent form when you book, so Dionna knows your goals and health history before you arrive. Your confirmation has the full studio address and parking directions, or your Zoom link.",
    checks: [
      "Your goals and health history, once, online",
      "Comfortable cotton clothes, socks, dry hair",
      "Up to 10 daily items for Biomagnetic sessions",
    ],
    button: { text: "Questions? Text Dionna", href: TEXT_DIONNA },
    Icon: Chat,
    image: "/images/d2.jpg",
    alt: "Dionna sitting on the session table in her studio",
    focus: "45%",
  },
  {
    tab: "Session",
    title: "Your session",
    text: "Settle in with a calming natural aroma and talk through what you're feeling. Then rest while Dionna works: gentle magnets, slow movement and breath, or oils and flowers, at your pace.",
    checks: [
      "Gentle and non-invasive",
      "You stay fully clothed",
      "About 2 hours for a first Biomagnetic session",
    ],
    button: { text: "Explore services", href: "/services" },
    Icon: Magnet,
    image: "/images/magnets.png",
    alt: "A client resting on the session table with magnets placed along his body",
    focus: "50%",
  },
  {
    tab: "After",
    title: "After your visit",
    text: "Together you go over what's supporting your body and what's working against it, plus simple things you can do at home. Pay the rest at your visit, and book a follow-up when you're ready.",
    checks: [
      "What your body showed, in plain words",
      "Balance by card, cash, Zelle or HSA/FSA",
      "Reschedule up to 24 hours ahead",
    ],
    button: { text: "Book a session", href: BOOK_HREF },
    Icon: Leaf,
    image: "/images/d12.jpg",
    alt: "Dionna holding a small bottle of herbal drops in her studio",
    focus: "50%",
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** The steps as cards that stack on top of each other while scrolling.
 *  Each card has a tab on top, set a little further along than the one
 *  before, so when the cards stack the tabs line up side by side. */
export default async function Steps() {
  const site = await getSite();
  return (
    <section className={styles.section}>
      <LayoutWrapper>
        <div className={styles.inner}>
          <header className={styles.header}>
            <SectionHeading text='The process' />
            <h2 className={`${styles.heading} h3`}>
              Your visit, <br /> step by step
            </h2>
          </header>

          <StepsList>
            {STEPS.map((s, i) => (
              <li
                key={s.tab}
                className={styles.item}
                style={{ "--i": i } as React.CSSProperties}
              >
                <span className={styles.tab}>
                  <s.Icon className={styles.tabIcon} />
                  Step {pad(i + 1)} · {s.tab}
                </span>

                <article className={styles.card}>
                  <div className={styles.content}>
                    <span className={styles.pill}>
                      <s.Icon className={styles.pillIcon} />
                      Step {i + 1} · {s.tab}
                    </span>
                    <h3 className={styles.title}>{s.title}</h3>
                    <p className={styles.text}>{fillSite(s.text, site)}</p>
                    <ul className={styles.checks}>
                      {s.checks.map((c) => (
                        <li key={c}>
                          <span className={styles.tick} aria-hidden='true' />
                          {c}
                        </li>
                      ))}
                    </ul>
                    <Button
                      href={linkFor(s.button.href, site)}
                      text={s.button.text}
                      className={styles.button}
                    />
                  </div>

                  <div className={styles.media}>
                    <Image
                      src={s.image}
                      alt={s.alt}
                      fill
                      sizes='(max-width: 768px) 100vw, 45vw'
                      className={styles.image}
                      style={{ objectPosition: `center ${s.focus}` }}
                    />
                  </div>
                </article>
              </li>
            ))}
          </StepsList>

          <p className={styles.note}>Results are based on each individual.</p>
        </div>
      </LayoutWrapper>
    </section>
  );
}
