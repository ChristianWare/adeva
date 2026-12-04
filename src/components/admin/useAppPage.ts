"use client";

import { useEffect } from "react";

/** The sign-in page and the admin are an app, not a site page, so the
 *  site's footer is hidden while one of them is on screen. It's done here,
 *  not in CSS alone, because the site keeps pages you've left in the
 *  background, and a hidden admin must not hide the footer everywhere. */
let showing = 0;

export function useAppPage() {
  useEffect(() => {
    showing += 1;
    document.documentElement.dataset.app = "true";
    return () => {
      showing -= 1;
      if (showing === 0) delete document.documentElement.dataset.app;
    };
  }, []);
}
