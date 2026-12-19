"use client";

// Asks before someone leaves a half-filled form, so nothing they typed is
// lost by accident. Used on the booking page and the admin's Add a
// booking page. While `when` is on:
//
// - Links (the menu, the footer, a "back" link, a link to another site)
//   open this page's own "Leave this page?" card first.
// - The browser's back button does the same. An extra history entry for
//   this page sits on top while the form is filled in, so pressing back
//   lands here and the card opens instead of the page changing.
// - Refreshing, closing the tab or typing a new address can't show a card
//   of our own: browsers only allow their built-in prompt there, so that
//   prompt is turned on instead.
//
// Links that open a new tab, text, call or email links, and links to a
// spot on this same page are left alone, since nothing is lost.

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import Lotus from "../icons/Lotus/Lotus";
import styles from "./LeaveGuard.module.css";

type Look = "site" | "admin";

const COPY: Record<
  Look,
  { title: string; text: string; stay: string; leave: string }
> = {
  site: {
    title: "Leave this page?",
    text: "Your booking isn't finished yet. If you leave now, everything you've entered will be lost.",
    stay: "Stay and finish",
    leave: "Leave anyway",
  },
  admin: {
    title: "Leave without saving?",
    text: "This booking hasn't been saved. If you leave now, everything you've entered will be lost.",
    stay: "Keep editing",
    leave: "Leave",
  },
};

/* ---------- The extra history entry ---------- */

const MARK = "__leaveGuard";
const marked = () =>
  typeof window !== "undefined" &&
  Boolean((window.history.state as Record<string, unknown> | null)?.[MARK]);

// True while this file steps back off its own entry, so that step isn't
// taken for the visitor pressing back.
let releasing = false;

function addMark() {
  if (marked()) return;
  window.history.pushState({ ...window.history.state, [MARK]: true }, "");
}

/** Takes the extra history entry off again, so the browser's back button
 *  works as normal. Call it (and wait) before moving to another page in
 *  code, such as after saving. */
export function releaseLeaveGuard(): Promise<void> {
  if (!marked()) return Promise.resolve();
  releasing = true;
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener("popstate", done);
      window.clearTimeout(timer);
      releasing = false;
      resolve();
    };
    const timer = window.setTimeout(done, 500);
    window.addEventListener("popstate", done);
    window.history.back();
  });
}

/* ---------- Asking from elsewhere ---------- */

let ask: ((go: () => void) => void) | null = null;

/** For leaving by a button rather than a link (signing out, say): shows
 *  the card first while a form is half filled, otherwise just goes. */
export function confirmLeave(go: () => void) {
  if (ask) ask(go);
  else go();
}

/* ---------- The guard ---------- */

export default function LeaveGuard({
  when,
  look = "site",
  fallback = "/",
  onLeave,
}: {
  /** On while there's something to lose. */
  when: boolean;
  look?: Look;
  /** Called when they choose Leave: what they entered can be let go. */
  onLeave?: () => void;
  /** Where "Leave" goes after the back button if there's no page before
   *  this one (the page was opened in a new tab). */
  fallback?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<(() => void) | null>(null);
  const leaving = useRef(false);

  const open = useCallback((go: () => void) => setPending(() => go), []);

  // Links, the back button and the browser's own prompt.
  useEffect(() => {
    if (!when) return;
    leaving.current = false;
    addMark();
    ask = open;

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      if (a.closest("[data-leave-guard]")) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download"))
        return;
      const url = new URL(a.href, window.location.href);
      if (url.protocol !== "http:" && url.protocol !== "https:") return;
      const here = window.location;
      const samePage =
        url.origin === here.origin &&
        url.pathname === here.pathname &&
        url.search === here.search;
      if (samePage) return;

      // Stop the link (and the menus' own click handlers) and ask first.
      e.preventDefault();
      e.stopPropagation();
      open(() => {
        if (url.origin !== here.origin) {
          window.location.assign(url.href);
          return;
        }
        void releaseLeaveGuard().then(() =>
          router.push(url.pathname + url.search + url.hash),
        );
      });
    };

    const onPop = () => {
      if (releasing || leaving.current) return;
      // Back was pressed and the extra entry is gone: put it back, ask.
      addMark();
      open(() => {
        const from = window.location.href;
        window.history.go(-2);
        // Nothing before this page: go somewhere sensible instead.
        window.setTimeout(() => {
          if (window.location.href === from) router.replace(fallback);
        }, 600);
      });
    };

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (leaving.current) return;
      e.preventDefault();
      // Older browsers need this set to show their prompt.
      e.returnValue = "";
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onBeforeUnload);
      if (ask === open) ask = null;
    };
  }, [when, open, router, fallback]);

  // Nothing left to lose (the booking went through, say): take the extra
  // history entry off so back works as normal.
  useEffect(() => {
    if (!when) void releaseLeaveGuard();
  }, [when]);

  const stay = useCallback(() => setPending(null), []);
  const leave = useCallback(() => {
    const go = pending;
    leaving.current = true;
    setPending(null);
    onLeave?.();
    go?.();
  }, [pending, onLeave]);

  if (!pending) return null;
  return createPortal(
    <LeaveCard look={look} onStay={stay} onLeave={leave} />,
    document.body,
  );
}

/* ---------- The card ---------- */

function LeaveCard({
  look,
  onStay,
  onLeave,
}: {
  look: Look;
  onStay: () => void;
  onLeave: () => void;
}) {
  const copy = COPY[look];
  const titleId = useId();
  const textId = useId();
  const stayRef = useRef<HTMLButtonElement>(null);
  const leaveRef = useRef<HTMLButtonElement>(null);
  const lenis = useLenis();

  // Staying is the safe choice, so it has the focus; Escape stays too.
  // The page behind doesn't scroll while the card is open.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    stayRef.current?.focus({ preventScroll: true });
    lenis?.stop();
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onStay();
      }
      // Tab moves between the two buttons only.
      if (e.key === "Tab") {
        e.preventDefault();
        const next =
          document.activeElement === stayRef.current
            ? leaveRef.current
            : stayRef.current;
        next?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
      lenis?.start();
      before?.focus?.({ preventScroll: true });
    };
  }, [lenis, onStay]);

  return (
    <div className={`${styles.wrap} ${styles[look]}`} data-leave-guard>
      <div className={styles.scrim} onClick={onStay} aria-hidden='true' />
      <div
        className={styles.card}
        role='alertdialog'
        aria-modal='true'
        aria-labelledby={titleId}
        aria-describedby={textId}
      >
        {look === "site" && (
          <span className={styles.icon} aria-hidden='true'>
            <Lotus className={styles.lotus} />
          </span>
        )}
        <h2 id={titleId} className={styles.title}>
          {copy.title}
        </h2>
        <p id={textId} className={styles.text}>
          {copy.text}
        </p>
        <div className={styles.btns}>
          <button
            ref={stayRef}
            type='button'
            className={`${styles.btn} ${styles.stay}`}
            onClick={onStay}
          >
            {copy.stay}
          </button>
          <button
            ref={leaveRef}
            type='button'
            className={`${styles.btn} ${styles.leave}`}
            onClick={onLeave}
          >
            {copy.leave}
          </button>
        </div>
      </div>
    </div>
  );
}
