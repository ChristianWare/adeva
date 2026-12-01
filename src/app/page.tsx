import Hero from "@/components/HomePage/Hero/Hero";
import Intro from "@/components/HomePage/Intro/Intro";
import WhatIsThis from "@/components/HomePage/WhatIsThis/WhatIsThis";
import Services from "@/components/HomePage/Services/Services";

export default function Home() {
  return (
    <main>
      <Hero />
      <Intro />
      <WhatIsThis />
      <Services />
    </main>
  );
}
