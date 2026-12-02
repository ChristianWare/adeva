import type { Metadata } from "next";
import HowItWorksHero from "@/components/HowItWorksPage/HowItWorksHero/HowItWorksHero";
import Steps from "@/components/HowItWorksPage/Steps/Steps";

export const metadata: Metadata = {
  title: "How It Works | Booking, Your Session & After | Adeva4Wellness",
  description:
    "How working with Dionna works: choosing a session, booking with a deposit, preparing for your visit, the session itself and what comes after.",
};

export default function HowItWorksPage() {
  return (
    <main>
      <HowItWorksHero />
      <Steps />
    </main>
  );
}
