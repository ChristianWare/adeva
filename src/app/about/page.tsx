import type { Metadata } from "next";
import AboutHero from "@/components/AboutPage/AboutHero/AboutHero";
import MeetDionna from "@/components/HomePage/MeetDionna/MeetDionna";
import StoryTimeline from "@/components/AboutPage/StoryTimeline/StoryTimeline";
import BeforeThis from "@/components/AboutPage/BeforeThis/BeforeThis";
import Training from "@/components/AboutPage/Training/Training";
import HowIWork from "@/components/AboutPage/HowIWork/HowIWork";
import Studio from "@/components/AboutPage/Studio/Studio";
import NextEvent from "@/components/HomePage/NextEvent/NextEvent";
import Testimonials from "@/components/HomePage/Testimonials/Testimonials";
import Faq from "@/components/HomePage/Faq/Faq";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import Droplet from "@/components/shared/icons/Droplet/Droplet";
import Breath from "@/components/shared/icons/Breath/Breath";

export const metadata: Metadata = {
  title: "About Dionna Carranza | Adeva4Wellness, Phoenix",
  description:
    "Meet Dionna Carranza, a Certified Herbalist and Biomagnetic practitioner and instructor sharing gentle, root-cause wellness in Central Phoenix since 2020.",
};

export default function AboutPage() {
  return (
    <main>
      <AboutHero />
      <MeetDionna
        image='/images/d8.jpg'
        imageAlt='Dionna Carranza sitting cross-legged in a leather chair in her studio'
        plateRole='Founder & Practitioner'
        label='About Dionna'
        heading='Dionna Carranza'
        subtitle='Herbalist, Biomagnetic Practitioner & Instructor, Human Garage BA Coach'
        paragraphs={[
          "I'm the founder of Adeva4Wellness. Before this, I was a cosmetologist for more than 20 years and owned a full-service salon, and I learned early that people remember how you make them feel.",
          "Since 2020 I've brought that same care to wellness: gentle, root-cause sessions that help your body find its balance, in a calm studio in Central Phoenix.",
        ]}
        credentials={[
          { text: "Certified Herbalist (SWHerbs)", Icon: Leaf },
          { text: "Biomagnetic practitioner & instructor", Icon: Magnet },
          { text: "Certified in Emotional Trauma Release", Icon: Droplet },
          { text: "Human Garage BA Coach", Icon: Breath },
          { text: "Working with clients since 2020", Icon: Lotus },
        ]}
        button={null}
      />
      <StoryTimeline />
      <BeforeThis />
      <HowIWork />
      <Training />
      <Studio />
      <NextEvent />
      <Testimonials />
      <Faq />
    </main>
  );
}
