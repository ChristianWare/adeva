import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import EventsHero from "@/components/EventsPage/EventsHero/EventsHero";
import EventsBrowser, {
  type ListedEvent,
} from "@/components/EventsPage/EventsBrowser/EventsBrowser";
import { EVENTS, eventDate, eventTime, kindLabel } from "@/lib/events";
import { SAMPLE_EVENTS } from "@/lib/sampleEvents";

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
  return [...EVENTS, ...SAMPLE_EVENTS]
    .filter((e) => new Date(e.end) > now)
    .sort((a, b) => +new Date(a.start) - +new Date(b.start))
    .map((e) => ({
      ...e,
      date: eventDate(e),
      time: eventTime(e),
      kindName: kindLabel(e.kind),
    }));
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
