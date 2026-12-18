"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { confirmLeave } from "@/components/shared/LeaveGuard/LeaveGuard";
import Logo from "@/components/shared/Logo/Logo";
import type { AdminUser } from "@/lib/admin/auth";
import { initials } from "@/lib/admin/data";
import { AdminStore } from "../store";
import { GuideProvider, HelpButton } from "../Guide/Guide";
import { IconExternal, IconLogOut, IconMore, IconX } from "../icons";
import { isActive, navFor } from "../nav";
import { useAdmin } from "../store";
import { useAppPage } from "../useAppPage";
import styles from "./AdminShell.module.css";

type Who =
  { state: "loading" } | { state: "error" } | { state: "in"; user: AdminUser };

/** The admin's frame: the green menu on the left on a computer, a top bar
 *  and bottom tabs on a phone. Nothing inside shows until the server has
 *  confirmed who is signed in. */
export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [who, setWho] = useState<Who>({ state: "loading" });
  const [more, setMore] = useState(false);
  useAppPage();

  /** Ends the session on the server, then opens the sign-in page with a
   *  full page load so nothing from this visit stays in memory. */
  const leave = useCallback(async () => {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    // A full page load on purpose: Next keeps pages you leave in memory,
    // and nothing from the admin should outlive signing out.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }, []);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/me", { cache: "no-store" });
      if (response.ok) {
        const data = (await response.json()) as { user: AdminUser };
        setWho({ state: "in", user: data.user });
        return;
      }
      // Signed out, or the login was removed or its password changed.
      // The cookie is cleared first so the sign-in page stays put.
      if (response.status === 401) return leave();
      setWho({ state: "error" });
    } catch {
      setWho({ state: "error" });
    }
  }, [leave]);

  useEffect(() => {
    // The answer arrives later, so this sets nothing during the effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  if (who.state !== "in") {
    return (
      <div className={styles.loading}>
        <Logo className={styles.loadingLogo} />
        {who.state === "error" && (
          <div className={styles.down} role='alert'>
            <p>The admin can&apos;t be reached right now.</p>
            <button
              type='button'
              className={styles.downBtn}
              onClick={() => {
                setWho({ state: "loading" });
                void load();
              }}
            >
              Try again
            </button>
          </div>
        )}
      </div>
    );
  }

  const user = who.user;

  const nav = navFor(user.role === "owner");
  const tabs = nav[0].items;
  const rest = nav.slice(1).flatMap((g) => g.items);
  const restActive = rest.some((i) => isActive(pathname, i.href));

  return (
    <AdminStore user={user}>
      <GuideProvider owner={user.role === "owner"}>
        <div className={styles.shell}>
          <aside className={styles.side}>
            <Link
              href='/admin'
              className={styles.brand}
              aria-label='Admin home'
            >
              <Logo className={styles.logo} fill='currentColor' />
            </Link>

            <nav className={styles.nav} aria-label='Admin'>
              {nav.map((g) => (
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
                      data-tour={i.href}
                    >
                      <span className={styles.itemIcon}>{i.icon}</span>
                      {i.title}
                      {i.href === "/admin/trash" && <TrashCount />}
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
              <HelpButton className={styles.footLink} />
              <Link href='/' className={styles.footLink}>
                <IconExternal /> View site
              </Link>
              <button
                type='button'
                className={styles.footLink}
                onClick={() => confirmLeave(leave)}
              >
                <IconLogOut /> Sign out
              </button>
            </div>
          </aside>

          <div className={styles.main}>
            <header className={styles.top}>
              <Link href='/admin' aria-label='Admin home'>
                <Logo className={styles.topLogo} />
              </Link>
              <div className={styles.topEnd}>
                <HelpButton className={styles.topHelp} label={false} />
                <span className={styles.avatarDark}>{initials(user.name)}</span>
              </div>
            </header>

            {children}
          </div>

          <nav className={styles.tabs} aria-label='Admin'>
            {tabs.map((i) => (
              <Link
                key={i.href}
                href={i.href}
                className={`${styles.tab} ${isActive(pathname, i.href) ? styles.tabOn : ""}`}
                aria-current={isActive(pathname, i.href) ? "page" : undefined}
                data-tour={i.href}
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
              data-tour='more'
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
                    {i.href === "/admin/trash" && <TrashCount />}
                  </Link>
                ))}
                <div className={styles.sheetFoot}>
                  <Link href='/' className={styles.footLink}>
                    <IconExternal /> View site
                  </Link>
                  <button
                    type='button'
                    className={styles.footLink}
                    onClick={() => confirmLeave(leave)}
                  >
                    <IconLogOut /> Sign out
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </GuideProvider>
    </AdminStore>
  );
}

/** How many things are in Trash, beside it in the menu. */
function TrashCount() {
  const { deletedBookings, deletedClients, deletedEvents } = useAdmin();
  const n =
    deletedBookings.length + deletedClients.length + deletedEvents.length;
  if (!n) return null;
  return (
    <span className={styles.itemCount} aria-label={`${n} in Trash`}>
      {n}
    </span>
  );
}
