"use client";

import { usePathname } from "next/navigation";
import PlausibleProvider from "next-plausible";
import { Suspense, useEffect, useRef, type ReactNode } from "react";
import { track, UNTRACKED } from "@/lib/analyticsEvents";

/** Adeva4Wellness's own Plausible script (Site settings > General > Site
 *  installation in Plausible). Not secret: it's in every page's source. */
const SCRIPT = "https://plausible.io/js/pa-4nbK9XclLYf1lE98XRBNI.js";

/** Plausible analytics for the website. Page views are sent from here,
 *  not by the script on its own, so the admin, signing in and clients'
 *  private links are never counted, even when reached from a public page.
 *  The script only loads on the live site (production on Vercel): local
 *  work and preview deploys aren't counted. */
export default function SiteAnalytics({ children }: { children: ReactNode }) {
  return (
    <PlausibleProvider src={SCRIPT} init={{ autoCapturePageviews: false }}>
      <Suspense fallback={null}>
        <Pageviews />
      </Suspense>
      {children}
    </PlausibleProvider>
  );
}

/** One page view per page opened, public pages only. The same page twice
 *  in a row is one view (React runs this twice while developing). */
function Pageviews() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (!pathname || pathname === last.current) return;
    last.current = pathname;
    if (UNTRACKED.test(pathname)) return;
    track("pageview");
  }, [pathname]);
  return null;
}
