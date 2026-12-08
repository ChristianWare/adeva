import "server-only";
import type { Event as EventRow } from "@prisma/client";
import type { AdminEvent } from "@/lib/admin/data";
import { toListed } from "@/lib/events";
import { rowToSite } from "@/lib/eventsData";

/** A saved event as the admin's Events page shows it. */
export function toAdminEvent(row: EventRow): AdminEvent {
  return {
    ...toListed(rowToSite(row)),
    mode: row.href ? "link" : "text",
    draft: !row.published,
    saved: true,
  };
}
