import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Faq from "@/components/HomePage/Faq/Faq";
import ServiceHero from "@/components/ServicePage/ServiceHero/ServiceHero";
import Overview from "@/components/ServicePage/Overview/Overview";
import Steps from "@/components/ServicePage/Steps/Steps";
import Options from "@/components/ServicePage/Options/Options";
import Prep from "@/components/ServicePage/Prep/Prep";
import Quote from "@/components/ServicePage/Quote/Quote";
import Related from "@/components/ServicePage/Related/Related";
import { SERVICE_CONTENT } from "@/lib/serviceContent";
import type { ServiceId } from "@/lib/serviceLinks";
import { SERVICE_PAGES, servicePage } from "@/lib/servicePages";
import Testimonials from "@/components/HomePage/Testimonials/Testimonials";

type Props = { params: Promise<{ slug: string }> };

/** One page per service, all built ahead of time. Any other slug is a
 *  404. */
export function generateStaticParams() {
  return SERVICE_PAGES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = servicePage((await params).slug);
  if (!s) return {};
  return {
    title: `${s.title} in Phoenix | Adeva4Wellness`,
    description: s.lead,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Sessions get "Results are based on each individual"; classes and
 *  training don't. */
const NO_RESULTS_NOTE: ServiceId[] = ["classes", "training"];

export default async function ServicePageRoute({ params }: Props) {
  const s = servicePage((await params).slug);
  if (!s) notFound();

  const id = s.id as ServiceId;
  const c = SERVICE_CONTENT[id];
  const related = c.related
    .map((r) => SERVICE_PAGES.find((p) => p.id === r))
    .filter((p) => p !== undefined);

  // Number the sections this service has, in page order, and list them in
  // "On this page".
  let n = 0;
  const next = () => pad(++n);
  const numbers = {
    overview: next(),
    about: c.about ? next() : undefined,
    goodFor: c.goodFor ? next() : undefined,
    steps: c.steps ? next() : undefined,
    options: c.options ? next() : undefined,
    prep: c.prep ? next() : undefined,
    testimonial: c.testimonial ? next() : undefined,
    related: next(),
  };
  const toc = [
    { id: "overview", label: "Overview" },
    c.about && { id: "about", label: c.about.label },
    c.steps && { id: "your-session", label: "Your session" },
    c.options && { id: "sessions", label: "Sessions" },
    c.prep && { id: "before-you-come", label: "Before you come" },
    c.testimonial && { id: "kind-words", label: "Kind words" },
    { id: "more-services", label: "More services" },
    { id: "faq", label: "FAQ" },
  ].filter((t) => !!t);

  return (
    <main>
      <ServiceHero service={s} />
      <Overview
        id='overview'
        content={c}
        toc={toc}
        numbers={numbers}
        showNote={!NO_RESULTS_NOTE.includes(id)}
      />
      {c.steps && numbers.steps && (
        <Steps
          id='your-session'
          number={numbers.steps}
          steps={c.steps}
          cta={c.cta}
          image={s.stepsImage?.src ?? s.image}
          focus={s.stepsImage?.focus ?? s.focus}
        />
      )}
      {c.options && numbers.options && (
        <Options id='sessions' number={numbers.options} options={c.options} />
      )}
      {c.prep && numbers.prep && (
        <Prep
          id='before-you-come'
          number={numbers.prep}
          prep={c.prep}
          cta={c.cta}
        />
      )}
      {c.testimonial && numbers.testimonial && (
        <Quote
          id='kind-words'
          number={numbers.testimonial}
          testimonial={c.testimonial}
        />
      )}
      <Related id='more-services' number={numbers.related} services={related} />
      <div id='faq'>
        <Faq items={c.faqs} />
      </div>
      <Testimonials />
    </main>
  );
}
