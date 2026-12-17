import Link from "next/link";
import Button from "@/components/shared/Button/Button";
import Nav from "@/components/shared/Nav/Nav";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import { BOOK_HREF } from "@/lib/booking";
import styles from "./NotFound.module.css";

const LINKS = [
  { label: "Services", href: "/services" },
  { label: "Events", href: "/events" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Contact", href: "/contact" },
];

/** The 404 page: a big "404" whose 0 is the lotus from the logo, a short
 *  line about it, and ways back into the site. */
export default function NotFound() {
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />
        <div className={styles.inner}>
          <p className={styles.tag}>
            <Lotus className={styles.tagIcon} />
            Page not found
          </p>

          <h1 className={styles.heading}>Hmm, this page isn&apos;t here…</h1>
          <p className={styles.sub}>
            …but you&apos;ll find plenty of calm on the home page.
          </p>

          <div className={styles.code}>
            <span className={styles.srOnly}>Error 404</span>
            <span className={styles.digit} aria-hidden='true'>
              4
            </span>
            <span className={styles.zero} aria-hidden='true'>
              <Lotus className={styles.lotus} />
            </span>
            <span className={styles.digit} aria-hidden='true'>
              4
            </span>
          </div>

          <div className={styles.buttons}>
            <Button href='/' text='Back to home' />
            <Button href={BOOK_HREF} text='Book a session' variant='outline' />
          </div>

          <nav className={styles.links} aria-label='Other pages'>
            <span className={styles.linksLabel}>Or try</span>
            <ul>
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
