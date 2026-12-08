import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import EventsHero from "@/components/EventsPage/EventsHero/EventsHero";
import EventsBrowser from "@/components/EventsPage/EventsBrowser/EventsBrowser";
import { toListed, type ListedEvent } from "@/lib/events";
import { EVENTS_TAG, listedEvents } from "@/lib/eventsData";

export const metadata: Metadata = {
  title: "Events & Classes | Group Fascia Classes in Phoenix | Adeva4Wellness",
  description:
    "Group fascia classes and workshops with Dionna across the Valley, often with partner studios, plus advanced training for certified practitioners.",
};

/** Upcoming events, soonest first, with dates written out. Re-checked
 *  every hour, so a finished event drops off on its own, and at once when
 *  one is published or changed in the admin. */
async function upcoming(): Promise<ListedEvent[]> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("hours");
  return (await listedEvents()).map(toListed);
}

export default async function EventsPage() {
  const events = await upcoming();
  return (
    <main>
      <EventsHero />
      <EventsBrowser events={events} />
    </main>
  );
}
