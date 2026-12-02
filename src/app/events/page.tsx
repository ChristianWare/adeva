import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import EventsHero from "@/components/EventsPage/EventsHero/EventsHero";
import EventsBrowser from "@/components/EventsPage/EventsBrowser/EventsBrowser";
import { EVENTS, toListed, type ListedEvent } from "@/lib/events";
import { ALL_EVENTS } from "@/lib/sampleEvents";

export const metadata: Metadata = {
  title: "Events & Classes | Group Fascia Classes in Phoenix | Adeva4Wellness",
  description:
    "Group fascia classes and workshops with Dionna across the Valley, often with partner studios, plus advanced training for certified practitioners.",
};

/** Upcoming events, soonest first, with dates written out. Re-checked
 *  every hour, so a finished event drops off on its own. */
async function upcoming(): Promise<ListedEvent[]> {
  "use cache";
  cacheLife("hours");
  const now = new Date();
  return ALL_EVENTS(EVENTS)
    .filter((e) => new Date(e.end) > now)
    .map(toListed);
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
