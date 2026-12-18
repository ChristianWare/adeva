import type { Metadata } from "next";
import ContactHero from "@/components/ContactPage/ContactHero/ContactHero";
import Visit from "@/components/ContactPage/Visit/Visit";
import Tips from "@/components/ContactPage/Tips/Tips";
import { hoursText } from "@/lib/hours";
import { getSite } from "@/lib/siteSettings";

export async function generateMetadata(): Promise<Metadata> {
  const { hours } = await getSite();
  return {
    title: "Contact | Adeva4Wellness, Central Phoenix",
    description: `Text, email or send Dionna a message. Sessions at her Central Phoenix studio ${hoursText(hours)}, with fascia classes across the Valley.`,
  };
}

export default function ContactPage() {
  return (
    <main>
      <ContactHero />
      <Visit />
      <Tips />
    </main>
  );
}
