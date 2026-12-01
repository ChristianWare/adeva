import type { Metadata } from "next";
import ServicesHero from "@/components/ServicesPage/ServicesHero/ServicesHero";

export const metadata: Metadata = {
  title:
    "Services | Biomagnetic Therapy, Fascia & Emotional Release in Phoenix",
  description:
    "Biomagnetic Adjustment Therapy, fascia maneuvers, emotional trauma release and gentle sessions for babies and children with Dionna in Central Phoenix. Studio and Zoom sessions.",
};

export default function ServicesPage() {
  return (
    <main>
      <ServicesHero />
    </main>
  );
}
