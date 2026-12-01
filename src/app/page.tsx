import Hero from "@/components/HomePage/Hero/Hero";
import Intro from "@/components/HomePage/Intro/Intro";
import WhatIsThis from "@/components/HomePage/WhatIsThis/WhatIsThis";
import NextEvent from "@/components/HomePage/NextEvent/NextEvent";
import Services from "@/components/HomePage/Services/Services";
import MeetDionna from "@/components/HomePage/MeetDionna/MeetDionna";
import FirstVisit from "@/components/HomePage/FirstVisit/FirstVisit";

export default function Home() {
  return (
    <main>
      <Hero />
      <Intro />
      <WhatIsThis />
      <NextEvent />
      <Services />
      <MeetDionna />
      <FirstVisit />
    </main>
  );
}
