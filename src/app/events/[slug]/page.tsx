import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { notFound } from "next/navigation";
import EventHero from "@/components/EventPage/EventHero/EventHero";
import EventDetails from "@/components/EventPage/EventDetails/EventDetails";
import MoreEvents from "@/components/EventPage/MoreEvents/MoreEvents";
import { EVENTS, toListed, type ListedEvent } from "@/lib/events";
import { ALL_EVENTS } from "@/lib/sampleEvents";

type Props = { params: Promise<{ slug: string }> };

const find = (slug: string) => ALL_EVENTS(EVENTS).find((e) => e.id === slug);

/** Every event gets its own page, built ahead of time. */
export function generateStaticParams() {
  return ALL_EVENTS(EVENTS).map((e) => ({ slug: e.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = find((await params).slug);
  if (!e) return {};
  return {
    title: `${e.title} | Events | Adeva4Wellness`,
    description: e.summary,
    // Sample events aren't real, so keep them out of Google.
    ...(e.sample && { robots: { index: false, follow: true } }),
  };
}

/** Up to three other upcoming events, soonest first. Re-checked every
 *  hour, so finished events drop off on their own. */
async function otherEvents(id: string): Promise<ListedEvent[]> {
  "use cache";
  cacheLife("hours");
  const now = new Date();
  return ALL_EVENTS(EVENTS)
    .filter((e) => e.id !== id && new Date(e.end) > now)
    .slice(0, 3)
    .map(toListed);
}

export default async function EventPage({ params }: Props) {
  const raw = find((await params).slug);
  if (!raw) notFound();
  const e = toListed(raw);
  const more = await otherEvents(e.id);

  return (
    <main>
      <EventHero event={e} />
      <EventDetails event={e} />
      <MoreEvents events={more} />
    </main>
  );
}
