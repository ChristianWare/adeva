import type { Metadata } from "next";
import ContactHero from "@/components/ContactPage/ContactHero/ContactHero";
import Visit from "@/components/ContactPage/Visit/Visit";
import Tips from "@/components/ContactPage/Tips/Tips";

export const metadata: Metadata = {
  title: "Contact | Adeva4Wellness, Central Phoenix",
  description:
    "Text, email or send Dionna a message. Sessions at her Central Phoenix studio Wednesday to Friday, 11am to 5pm, with fascia classes across the Valley.",
};

export default function ContactPage() {
  return (
    <main>
      <ContactHero />
      <Visit />
      <Tips />
    </main>
  );
}
