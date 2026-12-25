import "server-only";
import type { Event as EventRow } from "@prisma/client";
import type { AdminEvent } from "@/lib/admin/data";
import { toListed } from "@/lib/events";
import { rowToSite } from "@/lib/eventsData";

/** A saved event as the admin's Events page shows it. `sold` is how many
 *  tickets have been bought, for events that sell them here. */
export function toAdminEvent(row: EventRow, sold = 0): AdminEvent {
  return {
    ...toListed(rowToSite(row)),
    mode: row.sellTickets ? "tickets" : row.href ? "link" : "text",
    draft: !row.published,
    saved: true,
    photoCount: Array.isArray(row.photos) ? row.photos.length : 0,
    deletedAt: row.deletedAt?.toISOString(),
    ...(row.sellTickets && row.spots ? { spots: row.spots, sold } : {}),
  };
}
