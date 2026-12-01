"use client";

import Link from "next/link";
import { useState } from "react";
import Logo from "../Logo/Logo";
import Lotus from "../icons/Lotus/Lotus";
import styles from "./Nav.module.css";

const LINKS = [
  { label: "Services", href: "/services" },
  { label: "Events", href: "/events" },
  { label: "About", href: "/about" },
  { label: "First Visit", href: "/first-visit" },
];

const BOOK = { label: "Book a Session", href: "/book" };

export function BookButton({ className = "" }: { className?: string }) {
  return (
    <Link href={BOOK.href} className={`${styles.book} ${className}`}>
      <span className={styles.bookIcon}>
        <Lotus className={styles.bookLotus} />
      </span>
      {BOOK.label}
    </Link>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className={styles.wrap}>
      <nav className={styles.bar} aria-label='Main'>
        <ul className={styles.links}>
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={styles.link}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <Link href='/' className={styles.logoLink} onClick={close}>
          <Logo className={styles.logo} />
        </Link>

        <div className={styles.actions}>
          <BookButton className={styles.barBook} />
          <button
            type='button'
            className={styles.menuButton}
            aria-expanded={open}
            aria-controls='site-menu'
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <span
              className={`${styles.burger} ${open ? styles.burgerOpen : ""}`}
            />
          </button>
        </div>
      </nav>

      {/* Any link tapped in the menu closes it. */}
      <div
        id='site-menu'
        className={styles.menu}
        hidden={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) close();
        }}
      >
        <ul className={styles.menuLinks}>
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className={styles.menuLink}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <BookButton className={styles.menuBook} />
      </div>
    </header>
  );
}
