// Link preview for each event (see src/lib/og/ogImage.tsx): the event's
// cover photo and its title.
import { ogImage } from "@/lib/og/ogImage";
import { eventCover } from "@/lib/og/eventCover";
import { findEvent, siteEvents } from "@/lib/eventsData";
import { SAMPLE_EVENTS } from "@/lib/sampleEvents";

export const alt = "An event with Adeva4Wellness";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The same events as the pages; one published later gets its picture on
// its first share.
export async function generateStaticParams() {
  const all = [...(await siteEvents()), ...SAMPLE_EVENTS];
  return all.map((e) => ({ slug: e.id }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const e = await findEvent((await params).slug);
  return ogImage({
    background: await eventCover(e?.photos[0]?.src),
    title: e?.title ?? "Events & Classes",
  });
}
