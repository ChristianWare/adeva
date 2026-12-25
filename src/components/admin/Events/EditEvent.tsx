"use client";

import type { EventInput } from "@/lib/eventInput";
import type { AdminEvent } from "@/lib/admin/data";
import { docFromParagraphs } from "@/lib/richText";
import { useAdmin } from "../store";
import { PageHead } from "../ui";
import ui from "../ui.module.css";
import EventForm from "./EventForm";

/** The saved event's fields, back in the form's shape. */
function toInput(e: AdminEvent): EventInput {
  return {
    title: e.title,
    kind: e.kind,
    day: e.start.slice(0, 10),
    from: e.start.slice(11, 16),
    to: e.end.slice(11, 16),
    venue: e.venue,
    address: e.address,
    lat: e.location?.lat ?? null,
    lng: e.location?.lng ?? null,
    price: e.tickets
      ? e.tickets.priceCents
        ? (e.tickets.priceCents / 100).toFixed(e.tickets.priceCents % 100 ? 2 : 0)
        : ""
      : e.price.replace(/^\$/, ""),
    summary: e.summary,
    // Written in the editor, or the plain paragraphs of an older event.
    about: e.aboutDoc ?? docFromParagraphs(e.about ?? []),
    experience: (e.experience ?? []).join("\n"),
    mode: e.mode === "tickets" ? "tickets" : e.href ? "link" : "text",
    spots: e.tickets ? String(e.tickets.spots) : "20",
    href: e.href ?? "",
    ticketNote: e.ticketNote ?? "",
    photos: e.photos.map((p) => p.src),
    published: !e.draft,
  };
}

export default function EditEvent({ id }: { id: string }) {
  const { events, deletedEvents, ready } = useAdmin();
  // In Trash, it shows the same, with Restore and Delete for good on top
  // and nothing to change.
  const event =
    events.find((e) => e.id === id && e.saved) ??
    deletedEvents.find((e) => e.id === id);

  if (!event) {
    return (
      <div>
        <PageHead
          title={ready ? "Event not found" : "Loading…"}
          back={{ href: "/admin/events", text: "Events" }}
        />
        {ready && (
          <p className={ui.empty}>
            It may have been deleted. Events written into the site by site
            support can&apos;t be changed here.
          </p>
        )}
      </div>
    );
  }
  return (
    <EventForm
      key={`${event.id}${event.deletedAt ?? ""}`}
      id={event.id}
      initial={toInput(event)}
      saved={event}
      trashed={event.deletedAt ? event : undefined}
    />
  );
}
