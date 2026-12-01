import type { Metadata } from "next";
import AboutHero from "@/components/AboutPage/AboutHero/AboutHero";
import MeetDionna from "@/components/HomePage/MeetDionna/MeetDionna";
import StoryTimeline from "@/components/AboutPage/StoryTimeline/StoryTimeline";
import Lotus from "@/components/shared/icons/Lotus/Lotus";
import Leaf from "@/components/shared/icons/Leaf/Leaf";
import Magnet from "@/components/shared/icons/Magnet/Magnet";
import Droplet from "@/components/shared/icons/Droplet/Droplet";

export const metadata: Metadata = {
  title: "About Dionna Carranza | Adeva4Wellness, Phoenix",
  description:
    "Meet Dionna Carranza, a Certified Herbalist and BMA approved Biomagnetic instructor sharing gentle, root-cause wellness in Central Phoenix since 2020.",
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
        subtitle='Herbalist, Biomagnetic practitioner & instructor'
        paragraphs={[
          "I'm the founder of Adeva4Wellness and a business owner of more than 20 years. I started out selling burritos, and I learned early that people remember how you make them feel.",
          "Since 2020 I've brought that same care to wellness: gentle, root-cause sessions that help your body find its balance, in a calm studio in Central Phoenix.",
        ]}
        credentials={[
          { text: "Certified Herbalist (SWHerbs)", Icon: Leaf },
          { text: "BMA approved Biomagnetic instructor", Icon: Magnet },
          { text: "Certified in Emotional Trauma Release", Icon: Droplet },
          { text: "Working with clients since 2020", Icon: Lotus },
        ]}
        button={null}
      />
      <StoryTimeline />
    </main>
  );
}
