import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EventHero from "@/components/EventPage/EventHero/EventHero";
import EventDetails from "@/components/EventPage/EventDetails/EventDetails";
import MoreEvents from "@/components/EventPage/MoreEvents/MoreEvents";
import { toListed } from "@/lib/events";
import { findEvent, otherEvents, siteEvents } from "@/lib/eventsData";
import { SAMPLE_EVENTS } from "@/lib/sampleEvents";

type Props = { params: Promise<{ slug: string }> };

/** Event pages known when the site is built are made ahead of time; one
 *  published later is made on its first visit. */
export async function generateStaticParams() {
  const all = [...(await siteEvents()), ...SAMPLE_EVENTS];
  return all.map((e) => ({ slug: e.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await findEvent((await params).slug);
  if (!e) return {};
  return {
    title: `${e.title} | Events | Adeva4Wellness`,
    description: e.summary,
    // Sample events aren't real, so keep them out of Google.
    ...(e.sample && { robots: { index: false, follow: true } }),
  };
}

export default async function EventPage({ params }: Props) {
  const raw = await findEvent((await params).slug);
  if (!raw) notFound();
  const e = toListed(raw);
  const more = (await otherEvents(e.id)).map(toListed);

  return (
    <main>
      <EventHero event={e} />
      <EventDetails event={e} />
      <MoreEvents events={more} />
    </main>
  );
}
