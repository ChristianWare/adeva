import type { Metadata } from "next";
import LegalBody from "@/components/LegalPage/LegalBody/LegalBody";
import LegalHero from "@/components/LegalPage/LegalHero/LegalHero";
import { PRIVACY } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Privacy | Adeva4Wellness",
  description:
    "How Adeva4Wellness collects, uses and protects your information when you book, message or sign up for an event.",
};

export default function PrivacyPage() {
  return (
    <main>
      <LegalHero
        title={PRIVACY.title}
        lead={PRIVACY.lead}
        href='/privacy'
        updated={PRIVACY.updated}
        facts={PRIVACY.facts}
      />
      <LegalBody
        sections={PRIVACY.sections}
        other={{ href: "/policies", text: "Read the policies & disclaimer" }}
      />
    </main>
  );
}
