"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Logo from "@/components/shared/Logo/Logo";
import { parseUser, readUser, signOut, subscribeUser } from "@/lib/admin/auth";
import { initials } from "@/lib/admin/data";
import { AdminStore } from "../store";
import { IconExternal, IconLogOut, IconMore, IconX } from "../icons";
import { NAV, isActive } from "../nav";
import { useAppPage } from "../useAppPage";
import styles from "./AdminShell.module.css";

/** The admin's frame: the green menu on the left on a computer, a top bar
 *  and bottom tabs on a phone. Nothing inside shows until someone is
 *  signed in. */
export default function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  // undefined while the page loads, null when nobody is signed in.
  const raw = useSyncExternalStore(subscribeUser, readUser, () => undefined);
  const user = parseUser(raw);
  const [more, setMore] = useState(false);
  useAppPage();

  useEffect(() => {
    if (raw !== undefined && !user) router.replace("/login");
  }, [raw, user, router]);

  if (!user) {
    return (
      <div className={styles.loading}>
        <Logo className={styles.loadingLogo} />
      </div>
    );
  }

  const leave = () => {
    signOut();
    router.replace("/login");
  };

  const tabs = NAV[0].items;
  const rest = NAV.slice(1).flatMap((g) => g.items);
  const restActive = rest.some((i) => isActive(pathname, i.href));

  return (
    <AdminStore user={user}>
      <div className={styles.shell}>
        <aside className={styles.side}>
          <Link href='/admin' className={styles.brand} aria-label='Admin home'>
            <Logo className={styles.logo} fill='currentColor' />
          </Link>

          <nav className={styles.nav} aria-label='Admin'>
            {NAV.map((g) => (
              <div key={g.label} className={styles.group}>
                <p className={styles.groupLabel}>{g.label}</p>
                {g.items.map((i) => (
                  <Link
                    key={i.href}
                    href={i.href}
                    className={`${styles.item} ${isActive(pathname, i.href) ? styles.itemOn : ""}`}
                    aria-current={
                      isActive(pathname, i.href) ? "page" : undefined
                    }
                  >
                    <span className={styles.itemIcon}>{i.icon}</span>
                    {i.title}
                  </Link>
                ))}
              </div>
            ))}
          </nav>

          <div className={styles.foot}>
            <div className={styles.who}>
              <span className={styles.avatar}>{initials(user.name)}</span>
              <span className={styles.whoText}>
                <span className={styles.whoName}>{user.name}</span>
                <span className={styles.whoRole}>
                  {user.role === "owner" ? "Owner" : "Support"}
                </span>
              </span>
            </div>
            <Link href='/' className={styles.footLink}>
              <IconExternal /> View site
            </Link>
            <button type='button' className={styles.footLink} onClick={leave}>
              <IconLogOut /> Sign out
            </button>
          </div>
        </aside>

        <div className={styles.main}>
          <header className={styles.top}>
            <Link href='/admin' aria-label='Admin home'>
              <Logo className={styles.topLogo} />
            </Link>
            <span className={styles.avatarDark}>{initials(user.name)}</span>
          </header>

          <p className={styles.preview}>
            <span className={styles.previewTag}>Preview</span>
            Sample data. Nothing here is saved, and changes reset when you
            refresh.
          </p>

          {children}
        </div>

        <nav className={styles.tabs} aria-label='Admin'>
          {tabs.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className={`${styles.tab} ${isActive(pathname, i.href) ? styles.tabOn : ""}`}
              aria-current={isActive(pathname, i.href) ? "page" : undefined}
            >
              {i.icon}
              <span>{i.title}</span>
            </Link>
          ))}
          <button
            type='button'
            className={`${styles.tab} ${restActive || more ? styles.tabOn : ""}`}
            onClick={() => setMore(true)}
            aria-haspopup='dialog'
          >
            <IconMore />
            <span>More</span>
          </button>
        </nav>

        {more && (
          <div
            className={styles.sheetWrap}
            role='dialog'
            aria-modal='true'
            aria-label='More'
          >
            <button
              type='button'
              className={styles.scrim}
              aria-label='Close'
              onClick={() => setMore(false)}
            />
            <div className={styles.sheet}>
              <div className={styles.sheetHead}>
                <div className={styles.who}>
                  <span className={styles.avatar}>{initials(user.name)}</span>
                  <span className={styles.whoText}>
                    <span className={styles.whoName}>{user.name}</span>
                    <span className={styles.whoRole}>
                      {user.role === "owner" ? "Owner" : "Support"}
                    </span>
                  </span>
                </div>
                <button
                  type='button'
                  className={styles.sheetClose}
                  aria-label='Close'
                  onClick={() => setMore(false)}
                >
                  <IconX />
                </button>
              </div>
              {rest.map((i) => (
                <Link
                  key={i.href}
                  href={i.href}
                  className={`${styles.item} ${isActive(pathname, i.href) ? styles.itemOn : ""}`}
                  onClick={() => setMore(false)}
                >
                  <span className={styles.itemIcon}>{i.icon}</span>
                  {i.title}
                </Link>
              ))}
              <div className={styles.sheetFoot}>
                <Link href='/' className={styles.footLink}>
                  <IconExternal /> View site
                </Link>
                <button
                  type='button'
                  className={styles.footLink}
                  onClick={leave}
                >
                  <IconLogOut /> Sign out
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminStore>
  );
}
