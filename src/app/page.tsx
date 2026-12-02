import Hero from "@/components/HomePage/Hero/Hero";
import Intro from "@/components/HomePage/Intro/Intro";
import WhatIsThis from "@/components/HomePage/WhatIsThis/WhatIsThis";
import NextEvent from "@/components/HomePage/NextEvent/NextEvent";
import Services from "@/components/HomePage/Services/Services";
import MeetDionna from "@/components/HomePage/MeetDionna/MeetDionna";
import FirstVisit from "@/components/HomePage/FirstVisit/FirstVisit";
import WhoItsFor from "@/components/HomePage/WhoItsFor/WhoItsFor";
import Testimonials from "@/components/HomePage/Testimonials/Testimonials";
import Faq from "@/components/HomePage/Faq/Faq";
import HowIWork from "@/components/AboutPage/HowIWork/HowIWork";

export default function Home() {
  return (
    <main>
      <Hero />
      <Intro />
      <WhatIsThis />
      <NextEvent />
      <Services />
      <MeetDionna />
      <HowIWork swipe />
      <FirstVisit />
      <WhoItsFor />
      <Testimonials />
      <Faq />
    </main>
  );
}
