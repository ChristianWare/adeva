import Image from "next/image";
import Link from "next/link";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Nav from "@/components/shared/Nav/Nav";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import { BOOK_HREF } from "@/lib/booking";
import { CONTACT } from "@/lib/contact";
import ContactForm from "./ContactForm";
import styles from "./ContactHero.module.css";

const WAYS = [
  {
    label: "Book online",
    value: "Pick a time online",
    note: "Opens booking",
    href: BOOK_HREF,
  },
  {
    label: "Text",
    value: CONTACT.phoneDisplay,
    note: "Texts only",
    href: CONTACT.sms,
  },
  {
    label: "Email",
    value: CONTACT.email,
    note: "Any time",
    href: `mailto:${CONTACT.email}`,
  },
  {
    label: "Events",
    value: "Classes & workshops",
    note: "See what's next",
    href: "/events",
  },
];

/** Inside the same 2rem border as the other heroes: the ways to reach
 *  Dionna on the left, the message form on the right. */
export default function ContactHero() {
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />
        <div className={styles.inner}>
          <div className={styles.left}>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Contact", href: "/contact" },
              ]}
            />
            <h1 className={`h2 ${styles.heading}`}>
              Let&apos;s talk about how you feel.
            </h1>
            <p className={styles.lead}>
              Questions before booking? Send a message, text or email, and
              Dionna will get back to you herself.
            </p>

            <ul className={styles.ways}>
              {WAYS.map((w) => (
                <li key={w.label}>
                  <Link href={w.href} className={styles.way}>
                    <span className={styles.wayLabel}>{w.label}</span>
                    <span className={styles.wayValue}>{w.value}</span>
                    <span className={styles.wayNote}>{w.note}</span>
                    <span className={styles.circle} aria-hidden='true'>
                      <Arrow className={styles.arrow} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <div className={styles.person}>
              <span className={styles.avatar}>
                <Image
                  src='/images/d6.jpg'
                  alt=''
                  fill
                  sizes='48px'
                  className={styles.avatarImg}
                />
              </span>
              <span>
                <span className={styles.personName}>Dionna Carranza</span>
                <span className={styles.personRole}>
                  Founder · reads every message
                </span>
              </span>
            </div>
          </div>

          <ContactForm />
        </div>
      </div>
    </section>
  );
}
