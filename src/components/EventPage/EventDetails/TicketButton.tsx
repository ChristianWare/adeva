"use client";

import { useEffect, useState } from "react";
import Button from "@/components/shared/Button/Button";
import { eventPath, type ListedEvent } from "@/lib/events";
import type { TicketStatus } from "@/lib/tickets";
import styles from "./EventDetails.module.css";

/** The event page's ticket button, with spots left read fresh. Shows
 *  "Sold out" once they're gone. */
export default function TicketButton({ event: e }: { event: ListedEvent }) {
  const [status, setStatus] = useState<TicketStatus | null>(null);

  useEffect(() => {
    let live = true;
    fetch(`/api/events/${encodeURIComponent(e.id)}/tickets`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? (r.json() as Promise<TicketStatus>) : null))
      .then((s) => {
        if (live && s) setStatus(s);
      })
      .catch(() => null);
    return () => {
      live = false;
    };
  }, [e.id]);

  const free = !e.tickets?.priceCents;
  if (status && status.selling && (status.left === 0 || status.over)) {
    return (
      <p className={styles.soldOut}>
        {status.over ? "This event has started" : "Sold out"}
      </p>
    );
  }
  return (
    <>
      <Button
        href={`${eventPath(e)}/tickets`}
        text={free ? "Save my spot" : "Get tickets"}
        className={styles.button}
      />
      {status?.selling && (
        <p className={styles.spotsLeft}>
          {status.left} {status.left === 1 ? "spot" : "spots"} left
        </p>
      )}
    </>
  );
}
