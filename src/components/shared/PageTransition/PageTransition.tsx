"use client";

// A soft fade from one page to the next. The page you're leaving fades
// out as the new one fades in, using the browser's view transitions
// through React's <ViewTransition>. The fade itself is CSS, at the foot of
// globals.css. Wraps the pages in the root layout; the footer sits outside
// it.
//
// Each address gets its own key, so moving to another page swaps one
// boundary for another and the fade plays. Changes inside a page (a filter,
// a form step, a link to a spot on the same page) keep the same address
// and don't fade.
//
// The admin and its sign-in page don't fade: they're a work tool, and
// moving between its screens should be instant. They share one key, so the
// admin's sidebar also stays put from screen to screen.
//
// Browsers without view transitions change page as before, with no fade.

import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

const NO_FADE_ROUTES = /^\/(admin|login)(\/|$)/;

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const plain = NO_FADE_ROUTES.test(pathname);

  return (
    <ViewTransition
      key={plain ? "admin" : pathname}
      enter={plain ? "none" : "page-fade"}
      exit={plain ? "none" : "page-fade"}
      default='none'
    >
      {children}
    </ViewTransition>
  );
}
