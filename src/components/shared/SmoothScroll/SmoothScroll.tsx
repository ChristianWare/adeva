"use client";

// Smooth scrolling for the site, using Lenis (the same setup as Mesa
// Midnight). Mouse-wheel and trackpad scrolling glide to a stop; touch
// scrolling on phones stays native, and people who turn off motion on
// their device keep normal scrolling (Lenis checks that itself). Wraps the
// app in the root layout.
//
// The admin and its sign-in page keep normal browser scrolling: they're a
// work tool, full of lists and forms that are quicker to scan without it.

import { useEffect, type ReactNode } from "react";
import { ReactLenis, useLenis } from "lenis/react";
import "lenis/dist/lenis.css";

const NATIVE_SCROLL_ROUTES = /^\/(admin|login)(\/|$)/;

const onNativeRoute = () =>
  typeof window !== "undefined" &&
  NATIVE_SCROLL_ROUTES.test(window.location.pathname);

/** Going back or forward, the browser puts the page where you left it. A
 *  glide still in motion would drag it away again, so it's stopped first. */
function StopOnHistory() {
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;
    const stop = () => lenis.reset();
    window.addEventListener("popstate", stop);
    return () => window.removeEventListener("popstate", stop);
  }, [lenis]);

  return null;
}

export default function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        // How quickly the page catches up with the wheel: lower is
        // smoother and slower, higher is snappier. 0.1 is Lenis's default.
        lerp: 0.1,
        // Links to a spot on the same page (the "On this page" lists)
        // glide there, keeping the 40px gap set in globals.css.
        anchors: true,
        // Clicking through to another page stops any glide in progress,
        // so the new page opens at the top and stays there.
        stopInertiaOnNavigate: true,
        // Boxes with their own scrollbar (the menu, the waiver, a long
        // text field) scroll by themselves when the pointer is over them.
        allowNestedScroll: true,
        // Hand scrolling back to the browser on the admin routes above.
        prevent: () => onNativeRoute(),
        // Leave sideways gestures alone, so the rows that scroll sideways
        // (testimonials, service cards) still work with a trackpad.
        virtualScroll: ({ deltaX, deltaY }) =>
          Math.abs(deltaX) <= Math.abs(deltaY),
      }}
    >
      <StopOnHistory />
      {children}
    </ReactLenis>
  );
}
