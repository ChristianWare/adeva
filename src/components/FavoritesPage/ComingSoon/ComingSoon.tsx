import Image from "next/image";
import Breadcrumbs from "@/components/shared/Breadcrumbs/Breadcrumbs";
import Button from "@/components/shared/Button/Button";
import Nav from "@/components/shared/Nav/Nav";
import Instagram from "@/components/shared/icons/Instagram/Instagram";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import { BOOK_HREF } from "@/lib/booking";
import { CONTACT } from "@/lib/contact";
import styles from "./ComingSoon.module.css";

const instagram = CONTACT.social.find((s) => s.key === "instagram");

/** Favorites isn't ready yet: one framed panel that says so, with a way to
 *  book and a way to follow along in the meantime. */
export default function ComingSoon() {
  return (
    <section className={styles.hero}>
      <div className={styles.frame}>
        <Nav />
        <div className={styles.inner}>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Favorites", href: "/favorites" },
            ]}
          />
          <div className={styles.row}>
            <div className={styles.copy}>
              <p className={styles.tag}>
                <Lotus className={styles.tagIcon} aria-hidden='true' />
                Coming soon
              </p>
              <h1 className={`h2 ${styles.heading}`}>
                Dionna&apos;s <span className={styles.italic}>favorites</span>
              </h1>
              <p className={styles.lead}>
                The products, books and tools Dionna uses herself and shares
                with clients will live here soon. Until then, ask her about them
                at your session, or follow along on Instagram.
              </p>
              <div className={styles.buttons}>
                <Button href={BOOK_HREF} text='Book a session' />
                {instagram && (
                  <a
                    href={instagram.href}
                    className={styles.follow}
                    target='_blank'
                    rel='noopener noreferrer'
                  >
                    <Instagram
                      aria-hidden='true'
                      className={styles.followIcon}
                    />
                    Follow on Instagram
                  </a>
                )}
              </div>
            </div>
            <div className={styles.photo}>
              <Image
                src='/images/oils.jpg'
                alt=''
                fill
                preload
                sizes='(max-width: 968px) 100vw, 44vw'
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
