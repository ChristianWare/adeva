"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  flagsOf,
  money,
  priceOf,
  sessionShort,
  type AdminBooking,
} from "@/lib/admin/data";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import type { NewSignup } from "@/app/api/admin/new/route";
import { IconCalendar, IconFlag, IconTicket } from "../icons";
import { useAdmin } from "../store";
import { Card } from "../ui";
import ui from "../ui.module.css";
import styles from "./Today.module.css";

/** At most this many cards; the rest are a link away. */
const SHOW = 6;

type Item =
  | { kind: "booking"; at: string; b: AdminBooking }
  | { kind: "signup"; at: string; s: NewSignup };

const AZ = "America/Phoenix";
const dayOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: AZ });

/** "Today, 9:42 am", "Yesterday, 4:10 pm" or "Mon, Dec 14, 4:10 pm"
 *  ("today, …" in the middle of a sentence). */
export function when(iso: string, now: number, inSentence = false) {
  const d = new Date(iso);
  const time = d
    .toLocaleTimeString("en-US", {
      timeZone: AZ,
      hour: "numeric",
      minute: "2-digit",
    })
    .toLowerCase();
  const today = dayOf(new Date(now));
  const yesterday = dayOf(new Date(now - 86_400_000));
  const day = dayOf(d);
  if (day === today) return `${inSentence ? "today" : "Today"}, ${time}`;
  if (day === yesterday) {
    return `${inSentence ? "yesterday" : "Yesterday"}, ${time}`;
  }
  return `${d.toLocaleDateString("en-US", {
    timeZone: AZ,
    weekday: "short",
    month: "short",
    day: "numeric",
  })}, ${time}`;
}

/** What came in since Dionna last signed in: new bookings (from the
 *  website or added here) and event sign-ups, newest first. "Mark all as
 *  seen" starts the count again from now. */
export default function NewSince() {
  const { bookings, client, canSeeHealth, now, toast } = useAdmin();
  const [since, setSince] = useState<string | null>(null);
  const [signups, setSignups] = useState<NewSignup[]>([]);
  const [failed, setFailed] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/new", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { since: string | null; signups: NewSignup[] }) => {
        if (!live) return;
        setSince(data.since ?? new Date(0).toISOString());
        setSignups(data.signups);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  if (failed || since === null) return null;

  const items: Item[] = [
    ...bookings
      .filter((b) => b.online && b.bookedAt && b.bookedAt > since)
      .map((b) => ({ kind: "booking" as const, at: b.bookedAt!, b })),
    ...signups
      .filter((s) => s.at > since)
      .map((s) => ({ kind: "signup" as const, at: s.at, s })),
  ].sort((a, z) => z.at.localeCompare(a.at));

  const lastBooking = bookings
    .filter((b) => b.online && b.bookedAt)
    .sort((a, z) => z.bookedAt!.localeCompare(a.bookedAt!))[0];

  const clear = async () => {
    if (clearing) return;
    setClearing(true);
    const res = await fetch("/api/admin/new", { method: "POST" }).catch(
      () => null,
    );
    const data = (await res?.json().catch(() => null)) as {
      since?: string;
    } | null;
    setClearing(false);
    if (res?.ok && data?.since) {
      setSince(data.since);
      toast("All caught up");
    } else {
      toast("That couldn't be saved. Please try again.", "error");
    }
  };

  return (
    <div data-tour='new'>
      <Card
        title='New since you last signed in'
        count={items.length}
        action={
          items.length > 0 ? (
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost} ${ui.small}`}
              disabled={clearing}
              onClick={clear}
            >
              Mark all as seen
            </button>
          ) : undefined
        }
      >
        {items.length === 0 ? (
          <p className={ui.empty}>
            Nothing new since {when(since, now, true)}.
            {lastBooking && (
              <>
                {" "}
                The last booking came in{" "}
                {when(lastBooking.bookedAt!, now, true)} (
                {client(lastBooking.clientId)?.name ?? "a client"}).
              </>
            )}
          </p>
        ) : (
          <>
            <div className={styles.newRow}>
              {items.slice(0, SHOW).map((item) =>
                item.kind === "booking" ? (
                  <BookingCard
                    key={`b${item.b.id}`}
                    b={item.b}
                    name={client(item.b.clientId)?.name ?? "Client"}
                    flags={flagsOf(client(item.b.clientId)).length > 0}
                    canSeeHealth={canSeeHealth}
                    at={when(item.at, now)}
                  />
                ) : (
                  <Link
                    key={`s${item.s.id}`}
                    href='/admin/events'
                    className={styles.newCard}
                  >
                    <span className={styles.newKind}>
                      <IconTicket /> Event sign-up
                      <span className={styles.newAt}>{when(item.at, now)}</span>
                    </span>
                    <span className={styles.newName}>{item.s.name}</span>
                    <span className={styles.newWhat}>{item.s.title}</span>
                    <span className={styles.newTags}>
                      <span className={`${ui.pill} ${ui.completed}`}>
                        {item.s.quantity}{" "}
                        {item.s.quantity === 1 ? "spot" : "spots"} ·{" "}
                        {item.s.paid}
                      </span>
                      {item.s.testMode && (
                        <span className={ui.pill}>Test card</span>
                      )}
                    </span>
                  </Link>
                ),
              )}
            </div>
            {items.length > SHOW && (
              <p className={ui.muted} style={{ marginTop: "1.4rem" }}>
                And {items.length - SHOW} more.{" "}
                <Link href='/admin/bookings' className={ui.link}>
                  See all bookings
                </Link>
              </p>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function BookingCard({
  b,
  name,
  flags,
  canSeeHealth,
  at,
}: {
  b: AdminBooking;
  name: string;
  flags: boolean;
  canSeeHealth: boolean;
  at: string;
}) {
  const price = priceOf(b);
  const paid =
    b.depositPaid >= price
      ? `Paid in full · ${money(b.depositPaid)}`
      : b.depositPaid > 0
        ? `${money(b.depositPaid)} deposit`
        : "Nothing paid yet";
  return (
    <Link href={`/admin/bookings/${b.id}`} className={styles.newCard}>
      <span className={styles.newKind}>
        <IconCalendar /> New booking
        <span className={styles.newAt}>{at}</span>
      </span>
      <span className={styles.newName}>
        {name}
        {b.child ? ` · for ${b.child.name.split(" ")[0]}` : ""}
      </span>
      <span className={styles.newWhat}>
        {sessionShort(b.sessionId)}
        <br />
        {formatDay(b.day)} · {formatTime(b.start)}
        {b.location === "zoom" ? " · Zoom" : ""}
      </span>
      <span className={styles.newTags}>
        {b.status === "cancelled" ? (
          <span className={ui.pill}>Cancelled since</span>
        ) : (
          <span
            className={`${ui.pill} ${b.depositPaid > 0 ? ui.completed : ui.warn}`}
          >
            {paid}
          </span>
        )}
        {b.firstVisit && <span className={ui.pill}>First visit</span>}
        {flags && (
          <span className={ui.flag}>
            <IconFlag /> {canSeeHealth ? "Health notes" : "Health note"}
          </span>
        )}
        <span className={ui.pill}>
          {b.source === "Online" ? "Website" : "Added by you"}
        </span>
        {b.testMode && <span className={ui.pill}>Test card</span>}
      </span>
    </Link>
  );
}
