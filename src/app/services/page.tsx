import type { Metadata } from "next";
import AtAGlance from "@/components/ServicesPage/AtAGlance/AtAGlance";
import HowBooking from "@/components/ServicesPage/HowBooking/HowBooking";
import BeforeYouBook from "@/components/ServicesPage/BeforeYouBook/BeforeYouBook";
import Testimonials from "@/components/HomePage/Testimonials/Testimonials";
import Faq from "@/components/HomePage/Faq/Faq";
import { SERVICE_FAQS } from "@/lib/faqs";
import ServicesHero from "@/components/ServicesPage/ServicesHero/ServicesHero";
import ServicesList from "@/components/ServicesPage/ServicesList/ServicesList";

export const metadata: Metadata = {
  title:
    "Services | Biomagnetic Adjustment Therapy, Fascia & Emotional Release in Phoenix",
  description:
    "Biomagnetic Adjustment Therapy, fascia maneuvers, emotional trauma release and gentle sessions for babies and children with Dionna in Central Phoenix. Studio and Zoom sessions.",
};

export default function ServicesPage() {
  return (
    <main>
      <ServicesHero />
      <ServicesList />
      <AtAGlance />
      <HowBooking />
      <BeforeYouBook />
      <Testimonials />
      <Faq items={SERVICE_FAQS} />
    </main>
  );
}
