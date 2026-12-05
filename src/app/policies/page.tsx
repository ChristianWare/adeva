import type { Metadata } from "next";
import LegalBody from "@/components/LegalPage/LegalBody/LegalBody";
import LegalHero from "@/components/LegalPage/LegalHero/LegalHero";
import { POLICIES } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Policies & Disclaimer | Adeva4Wellness",
  description:
    "Booking, deposits, rescheduling and event policies for Adeva4Wellness in Central Phoenix, and what a session with Dionna is and isn't.",
};

export default function PoliciesPage() {
  return (
    <main>
      <LegalHero
        title={POLICIES.title}
        lead={POLICIES.lead}
        href='/policies'
        updated={POLICIES.updated}
        facts={POLICIES.facts}
      />
      <LegalBody
        sections={POLICIES.sections}
        other={{ href: "/privacy", text: "Read the privacy policy" }}
      />
    </main>
  );
}
