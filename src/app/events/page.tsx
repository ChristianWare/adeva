import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { Suspense } from "react";
import EventsHero from "@/components/EventsPage/EventsHero/EventsHero";
import EventsBrowser from "@/components/EventsPage/EventsBrowser/EventsBrowser";
import { EventsListSkeleton } from "@/components/EventsPage/EventsListSkeleton";
import PastEvents from "@/components/EventsPage/PastEvents/PastEvents";
import { toListed, type ListedEvent } from "@/lib/events";
import { EVENTS_TAG, listedEvents, pastEvents } from "@/lib/eventsData";

export const metadata: Metadata = {
  title: "Events & Classes | Group Fascia Classes in Phoenix | Adeva4Wellness",
  description:
    "Group fascia classes and workshops with Dionna across the Valley, often with partner studios, plus advanced training for certified practitioners.",
};

/** Upcoming events, soonest first, with dates written out. Re-checked
 *  every hour, so a finished event moves down to "Past events" on its own, and at once when
 *  one is published or changed in the admin. */
async function upcoming(): Promise<ListedEvent[]> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("hours");
  return (await listedEvents()).map(toListed);
}

/** Events that have ended, the latest first, re-checked the same way. */
async function past(): Promise<ListedEvent[]> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("hours");
  return (await pastEvents()).slice(0, 60).map(toListed);
}

/** The hero is the same for everyone, so it shows at once. The lists wait
 *  for the events; until they arrive, grey shapes in the same layout hold
 *  their place (EventsListSkeleton), so the footer stays at the bottom. */
export default function EventsPage() {
  return (
    <main>
      <EventsHero />
      <Suspense fallback={<EventsListSkeleton />}>
        <EventsLists />
      </Suspense>
    </main>
  );
}

async function EventsLists() {
  const [events, ended] = await Promise.all([upcoming(), past()]);
  return (
    <>
      <EventsBrowser events={events} />
      <PastEvents events={ended} />
    </>
  );
}
