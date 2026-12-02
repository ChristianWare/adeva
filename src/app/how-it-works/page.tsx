import type { Metadata } from "next";
import HowItWorksHero from "@/components/HowItWorksPage/HowItWorksHero/HowItWorksHero";
import Steps from "@/components/HowItWorksPage/Steps/Steps";
import Stories from "@/components/HowItWorksPage/Stories/Stories";
import Commitments from "@/components/HowItWorksPage/Commitments/Commitments";
import Difference from "@/components/HowItWorksPage/Difference/Difference";
import Faq from "@/components/HomePage/Faq/Faq";
import { HOW_IT_WORKS_FAQS } from "@/lib/faqs";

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
      <Stories />
      <Commitments />
      <Difference />
      <Faq items={HOW_IT_WORKS_FAQS} />
    </main>
  );
}
