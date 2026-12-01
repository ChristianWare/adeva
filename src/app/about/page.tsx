import type { Metadata } from "next";
import AboutHero from "@/components/AboutPage/AboutHero/AboutHero";

export const metadata: Metadata = {
  title: "About Dionna Carranza | Adeva4Wellness, Phoenix",
  description:
    "Meet Dionna Carranza, a Certified Herbalist and BMA approved Biomagnetic instructor sharing gentle, root-cause wellness in Central Phoenix since 2020.",
};

export default function AboutPage() {
  return (
    <main>
      <AboutHero />
    </main>
  );
}
