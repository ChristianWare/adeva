import type { Metadata } from "next";
import "./globals.css";
import localFont from "next/font/local";
import { siteUrl } from "@/lib/siteUrl";

import Footer from "@/components/shared/Footer/Footer";
import PageTransition from "@/components/shared/PageTransition/PageTransition";
import SiteAnalytics from "@/components/shared/SiteAnalytics/SiteAnalytics";
import SmoothScroll from "@/components/shared/SmoothScroll/SmoothScroll";
import { SiteInfoProvider } from "@/components/shared/SiteInfo/SiteInfo";
import { getSite } from "@/lib/siteSettings";

const HedvigLettersSerif = localFont({
  src: "../../public/fonts/HedvigLettersSerif.ttf",
  variable: "--HedvigLettersSerif",
  display: "swap",
});

const InterTight = localFont({
  src: "../../public/fonts/InterTight400.ttf",
  variable: "--InterTight",
  display: "swap",
});

const InterTight600 = localFont({
  src: "../../public/fonts/InterTight600.ttf",
  variable: "--InterTight600",
  display: "swap",
});

const InterTight700 = localFont({
  src: "../../public/fonts/InterTight700.ttf",
  variable: "--InterTight700",
  display: "swap",
});

const GeneralSans = localFont({
  src: "../../public/fonts/GeneralSans.otf",
  variable: "--GeneralSans",
  display: "swap",
});

export const metadata: Metadata = {
  // Link previews need full addresses for their pictures: whichever
  // address the site is running at (see lib/siteUrl.ts).
  metadataBase: siteUrl(),
  openGraph: {
    siteName: "Adeva4Wellness",
    type: "website",
    locale: "en_US",
  },
  title: "Biomagnetic Adjustment Therapy & Fascia Maneuvers in Phoenix | Adeva4Wellness",
  description:
    "Gentle, non-invasive Biomagnetic Adjustment Therapy, fascia maneuvers and emotional release with Dionna in Central Phoenix. Book a session or join an event.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Dionna's details from the admin, for the parts of pages that run in
  // the browser (cached; refreshed when she saves).
  const site = await getSite();
  return (
    <html
      lang='en'
      // Tells Next to switch off the CSS smooth scrolling (globals.css)
      // while it changes page, so a new page opens at the top at once.
      data-scroll-behavior='smooth'
      className={`${HedvigLettersSerif.variable} ${InterTight.variable} ${InterTight600.variable} ${InterTight700.variable} ${GeneralSans.variable}`}
    >
      <body>
        <SiteInfoProvider value={site}>
          <SiteAnalytics>
            <SmoothScroll>
              <PageTransition>{children}</PageTransition>
              <Footer />
            </SmoothScroll>
          </SiteAnalytics>
        </SiteInfoProvider>
      </body>
    </html>
  );
}
