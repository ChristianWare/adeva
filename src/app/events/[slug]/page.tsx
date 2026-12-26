import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import EventHero from "@/components/EventPage/EventHero/EventHero";
import EventDetails from "@/components/EventPage/EventDetails/EventDetails";
import EventPageSkeleton from "@/components/EventPage/EventPageSkeleton";
import MoreEvents from "@/components/EventPage/MoreEvents/MoreEvents";
import { toListed } from "@/lib/events";
import { findEvent, otherEvents, siteEvents } from "@/lib/eventsData";
import Testimonials from "@/components/HomePage/Testimonials/Testimonials";

type Props = { params: Promise<{ slug: string }> };

/** Event pages known when the site is built are made ahead of time; one
 *  published later is made on its first visit. */
export async function generateStaticParams() {
  return (await siteEvents()).map((e) => ({ slug: e.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await findEvent((await params).slug);
  if (!e) return {};
  return {
    title: `${e.title} | Events | Adeva4Wellness`,
    description: e.summary,
  };
}

/** While the event loads, grey shapes stand in for every section, in the
 *  page's own layout (EventPageSkeleton). The page is its full height from
 *  the first moment, so the footer stays at the bottom and nothing jumps
 *  when the event arrives. An event made ahead of time has nothing to
 *  wait for and shows at once. */
export default function EventPage({ params }: Props) {
  return (
    <Suspense fallback={<EventPageSkeleton />}>
      <EventContent params={params} />
    </Suspense>
  );
}

async function EventContent({ params }: Props) {
  const raw = await findEvent((await params).slug);
  if (!raw) notFound();
  const e = toListed(raw);
  const more = (await otherEvents(e.id)).map(toListed);

  return (
    <main>
      <EventHero event={e} />
      <EventDetails event={e} />
      <MoreEvents events={more} />
      <Testimonials />
    </main>
  );
}
