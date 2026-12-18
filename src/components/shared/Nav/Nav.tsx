"use client";

// The site nav. On wide screens: links, the logo and Book a Session in a
// tab hanging from the top of the hero. At 1268px and below the links fold
// into a full-screen menu: the logo and close at the top, the pages as big
// rows, then Book a Session and ways to get in touch at the bottom.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useLenis } from "lenis/react";
import Logo from "../Logo/Logo";
import Button from "../Button/Button";
import Arrow from "../icons/Arrow/Arrow";
import Facebook from "../icons/Facebook/Facebook";
import Instagram from "../icons/Instagram/Instagram";
import TikTok from "../icons/TikTok/TikTok";
import YouTube from "../icons/YouTube/YouTube";
import { CONTACT } from "@/lib/contact";
import styles from "./Nav.module.css";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";
import { hoursText } from "@/lib/hours";

const LINKS = [
  { label: "Services", href: "/services" },
  { label: "Events", href: "/events" },
  { label: "How it works", href: "/how-it-works" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

/** The full-screen menu's rows. */
const MENU_LINKS = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Events", href: "/events" },
  { label: "How it works", href: "/how-it-works" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const SOCIAL_ICONS = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: YouTube,
  tiktok: TikTok,
};

const noop = () => () => {};

/** The width at and below which the links fold into the menu. */
const MENU_MAX = 1268;

const BOOK = { label: "Book a Session", href: "/book" };

export function BookButton({ className = "" }: { className?: string }) {
  return (
    <Button
      href={BOOK.href}
      text={BOOK.label}
      variant='green'
      className={className}
    />
  );
}

type NavProps = {
  /** light: a near-white tab, for pages where the nav sits on the plain
   *  page colour instead of a photo. */
  tone?: "page" | "light";
};

export default function Nav({ tone = "page" }: NavProps) {
  const site = useSite();
  const pathname = usePathname() ?? "/";
  const lenis = useLenis();
  // The menu remembers the page it was opened on, so it closes by itself
  // when a link takes you somewhere else.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  // Drawn into <body>, so only once we're in the browser.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const burgerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const openMenu = () => setOpenOn(pathname);
  const closeMenu = () => {
    setOpenOn(null);
    burgerRef.current?.focus();
  };

  // Lock page scroll, listen for Escape, and close if the window widens.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Smooth scrolling moves the page itself, so it has to pause too.
    lenis?.stop();
    // Next frame, once the menu is no longer inert.
    const raf = requestAnimationFrame(() => closeRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    const wide = window.matchMedia(`(min-width: ${MENU_MAX + 1}px)`);
    const onWide = () => wide.matches && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prev;
      lenis?.start();
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open, lenis]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
  const tab = open ? 0 : -1;

  const menu = (
    <div
      id='site-menu'
      className={`${styles.menu} ${open ? styles.menuOpen : ""}`}
      role='dialog'
      aria-modal='true'
      aria-label='Menu'
      aria-hidden={!open}
      inert={!open}
      data-lenis-prevent
    >
      <div className={styles.menuTop}>
        <Link href='/' className={styles.menuLogo} onClick={closeMenu}>
          <Logo className={styles.menuLogoSvg} />
        </Link>
        <button
          ref={closeRef}
          type='button'
          className={styles.close}
          aria-label='Close menu'
          onClick={closeMenu}
          tabIndex={tab}
        >
          <span className={styles.closeX} aria-hidden='true' />
        </button>
      </div>

      <ul className={styles.menuLinks}>
        {MENU_LINKS.map((l, i) => {
          const active = isActive(l.href);
          return (
            <li
              key={l.label}
              className={styles.menuItem}
              style={{ "--i": i } as React.CSSProperties}
            >
              <Link
                href={l.href}
                className={`${styles.menuLink} ${active ? styles.menuLinkActive : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpenOn(null)}
                tabIndex={tab}
              >
                <span className={styles.menuNum}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className={styles.menuLabel}>{l.label}</span>
                <span className={styles.menuArrow} aria-hidden='true'>
                  <Arrow />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className={styles.menuFoot}>
        <Button
          href={BOOK.href}
          text={BOOK.label}
          variant='green'
          className={styles.menuBook}
        />
        <div className={styles.menuContact}>
          <a href={site.sms} className={styles.menuText} tabIndex={tab}>
            Text Dionna · {site.phone}
          </a>
          <span className={styles.menuHours}>{hoursText(site.hours)}</span>
        </div>
        <ul className={styles.menuSocial}>
          {CONTACT.social.map((s) => {
            const Icon = SOCIAL_ICONS[s.key];
            return (
              <li key={s.key}>
                <a
                  href={s.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  aria-label={s.label}
                  className={styles.menuSocialLink}
                  tabIndex={tab}
                >
                  <Icon strokeWidth={s.key === "tiktok" ? 2 : undefined} />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );

  return (
    <header
      className={`${styles.wrap} ${tone === "light" ? styles.light : ""}`}
    >
      <nav className={styles.bar} aria-label='Main'>
        <ul className={styles.links}>
          {LINKS.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className={styles.link}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <Link href='/' className={styles.logoLink}>
          <Logo className={styles.logo} />
        </Link>

        <div className={styles.actions}>
          <BookButton className={styles.barBook} />
          <button
            ref={burgerRef}
            type='button'
            className={styles.menuButton}
            aria-expanded={open}
            aria-controls='site-menu'
            aria-label='Open menu'
            onClick={openMenu}
          >
            <span className={styles.burger} />
          </button>
        </div>
      </nav>
      {mounted ? createPortal(menu, document.body) : null}
    </header>
  );
}
