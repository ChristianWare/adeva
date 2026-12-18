"use client";

import type { ReactNode } from "react";
import { useLenis } from "lenis/react";

/** The hero's "Learn more" tab: glides down to the section with this id,
 *  without adding it to the address (so a refresh or a shared link still
 *  opens at the top). Without JavaScript it's a plain link there. */
export default function LearnMore({
  to,
  className,
  children,
}: {
  to: string;
  className?: string;
  children: ReactNode;
}) {
  const lenis = useLenis();
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        const target = document.getElementById(to);
        if (!target) return;
        e.preventDefault();
        // Keeps the gap set by scroll-margin-top in globals.css.
        const gap = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        if (lenis) lenis.scrollTo(target, { offset: -gap });
        else {
          const reduce = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
        }
      }}
    >
      {children}
    </a>
  );
}
