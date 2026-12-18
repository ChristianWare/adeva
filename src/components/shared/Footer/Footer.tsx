import Image from "next/image";
import Link from "next/link";
import { cacheLife, cacheTag } from "next/cache";
import Button from "../Button/Button";
import LayoutWrapper from "../LayoutWrapper";
import Logo from "../Logo/Logo";
import Facebook from "../icons/Facebook/Facebook";
import Instagram from "../icons/Instagram/Instagram";
import Leaf from "../icons/Leaf/Leaf";
import Magnet from "../icons/Magnet/Magnet";
import Mail from "../icons/Mail/Mail";
import Phone from "../icons/Phone/Phone";
import TikTok from "../icons/TikTok/TikTok";
import YouTube from "../icons/YouTube/YouTube";
import Location from "../icons/Location/Location";
import Clock from "../icons/Clock/Clock";
import { CONTACT } from "@/lib/contact";
import { getSite, SITE_TAG } from "@/lib/siteSettings";
import styles from "./Footer.module.css";
import { hoursText } from "@/lib/hours";

const QUICK = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Events", href: "/events" },
  { label: "How it works", href: "/how-it-works" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const MORE = [
  { label: "Book a Session", href: "/book" },
  { label: "Favorites", href: "/favorites" },
  { label: "Policies & Disclaimer", href: "/policies" },
  { label: "Privacy", href: "/privacy" },
];

const SOCIAL_ICONS = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: YouTube,
  tiktok: TikTok,
};

export default async function Footer() {
  "use cache";
  // The year, and Dionna's details when she saves them in Settings.
  cacheLife("days");
  cacheTag(SITE_TAG);
  const site = await getSite();
  const year = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <LayoutWrapper>
        <div className={styles.panel}>
          <div className={styles.bgWrap} aria-hidden='true'>
            <Image
              src='/images/d12.jpg'
              alt=''
              fill
              sizes='100vw'
              className={styles.bg}
            />
          </div>
          <span className={styles.fade} aria-hidden='true' />

          {/* Closing call to action */}
          <div className={styles.cta}>
            <h2 className={styles.ctaHeading}>
              Come as you are. Leave lighter.
            </h2>
            <p className={styles.ctaText}>
              Join a class with others, or book time one-on-one. Either way,
              you&apos;ll be in gentle, caring hands.
            </p>
            <div className={styles.ctaButtons}>
              <Button href='/book' text='Book a session' variant='dark' />
              <Button
                href='/events'
                text='See upcoming events'
                variant='light'
              />
            </div>
          </div>

          <div className={styles.columns}>
            <div className={styles.brand}>
              <Link
                href='/'
                className={styles.logoLink}
                aria-label='Adeva4Wellness home'
              >
                <Logo className={styles.logo} />
              </Link>
              <p className={styles.tagline}>
                Where Earth &amp; Body Connect. Gentle, root-cause wellness in
                Central Phoenix.
              </p>
              <ul className={styles.badges}>
                <li>
                  <Magnet /> Biomagnetic instructor
                </li>
                <li>
                  <Leaf /> Certified Herbalist
                </li>
              </ul>
              <ul className={styles.social}>
                {CONTACT.social.map((s) => {
                  const Icon = SOCIAL_ICONS[s.key];
                  return (
                    <li key={s.key}>
                      <a
                        href={s.href}
                        target='_blank'
                        rel='noopener noreferrer'
                        aria-label={s.label}
                        className={styles.socialLink}
                      >
                        <Icon
                          strokeWidth={s.key === "tiktok" ? 2 : undefined}
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            <nav className={styles.col} aria-label='Quick links'>
              <p className={styles.colTitle}>Quick links</p>
              <ul>
                {QUICK.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={styles.link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav className={styles.col} aria-label='More'>
              <p className={styles.colTitle}>More</p>
              <ul>
                {MORE.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={styles.link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div className={styles.col}>
              <p className={styles.colTitle}>Get in touch</p>
              <ul className={styles.contact}>
                <li>
                  <span className={styles.contactIcon}>
                    <Phone />
                  </span>
                  <a href={site.sms} className={styles.link}>
                    Text {site.phone}
                    <span className={styles.small}>Texts only, please</span>
                  </a>
                </li>
                <li>
                  <span className={styles.contactIcon}>
                    <Mail />
                  </span>
                  <a href={`mailto:${site.email}`} className={styles.link}>
                    {site.email}
                  </a>
                </li>
                <li>
                  <span className={styles.contactIcon}>
                    <Location />
                  </span>
                  <span>
                    {site.area}
                    <span className={styles.small}>{CONTACT.areaNote}</span>
                  </span>
                </li>
                <li>
                  <span className={styles.contactIcon}>
                    <Clock />
                  </span>
                  <span>{hoursText(site.hours)}</span>
                </li>
              </ul>
            </div>
          </div>

          <div className={styles.bottom}>
            <p className={styles.disclaimer}>
              Biomagnetic Adjustment Therapy, fascia maneuvers, emotional
              release work and herbal support are wellness practices, not
              medical care. Dionna does not diagnose, treat, cure or heal any
              disease or condition. Results are based on each individual.{" "}
              <Link href='/policies#disclaimer' className={styles.inlineLink}>
                Full disclaimer
              </Link>
            </p>
            <p className={styles.copy}>
              © {year} Adeva4Wellness LLC. All rights reserved.
            </p>
          </div>
        </div>
      </LayoutWrapper>
    </footer>
  );
}
