"use client";

import { useEffect, useState } from "react";
import type { AdminBooking } from "@/lib/admin/data";
import { addDays, shortDate } from "@/lib/admin/data";
import type { ReminderSettings } from "@/lib/reminders";
import ui from "../ui.module.css";

/** What the client has been emailed for a saved booking, and what's
 *  still to come. The reminders go out each morning (lib/reminders.ts):
 *  3 days before (or 2, catching up), the day before, and a thank-you
 *  the day after (or 2). */
export default function ReminderRows({
  b,
  hasEmail,
  today,
}: {
  b: AdminBooking;
  hasEmail: boolean;
  today: string;
}) {
  const [on, setOn] = useState<ReminderSettings | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/reminders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { settings: ReminderSettings } | null) => {
        if (live && data) setOn(data.settings);
      })
      .catch(() => null);
    return () => {
      live = false;
    };
  }, []);

  const sent = b.sent ?? {};
  const stopped = b.status === "cancelled";

  /** `first` and `last`: the days it can go out. Booked on or after
   *  `lateFrom`, it's skipped (the confirmation covered it). */
  const before = (
    key: "soon" | "tomorrow",
    first: string,
    last: string,
    lateFrom: string,
    late: string,
  ) => {
    const at = sent[key];
    if (at) return `Sent ${shortDate(at)}`;
    if (!hasEmail) return "No email on file";
    if (stopped) return "Stopped (cancelled)";
    if (on && !on[key]) return "Off in Settings";
    if (b.bookedOn >= lateFrom) return late;
    if (today > last || b.status !== "confirmed") return "Not sent";
    return `Goes out ${shortDate(today > first ? today : first)}`;
  };

  const thanks = () => {
    if (sent.thankYou) return `Sent ${shortDate(sent.thankYou)}`;
    if (!hasEmail) return "No email on file";
    if (stopped) return "Stopped (cancelled)";
    if (b.status === "no-show") return "Not sent (no-show)";
    if (on && !on.thankYou) return "Off in Settings";
    const first = addDays(b.day, 1);
    const last = addDays(b.day, 2);
    if (today > last) return "Not sent";
    return `Goes out ${shortDate(today > first ? today : first)}`;
  };

  const rows = [
    {
      label: "Confirmation",
      value: sent.confirmation
        ? `Sent ${shortDate(sent.confirmation)}`
        : hasEmail
          ? "Not sent"
          : "No email on file",
    },
    {
      label: "3 days before",
      value: before(
        "soon",
        addDays(b.day, -3),
        addDays(b.day, -2),
        addDays(b.day, -3),
        "Skipped: booked 3 days or less ahead",
      ),
    },
    {
      label: "The day before",
      value: before(
        "tomorrow",
        addDays(b.day, -1),
        addDays(b.day, -1),
        addDays(b.day, -1),
        "Skipped: booked the day before",
      ),
    },
    { label: "The day after", value: thanks() },
  ];

  return (
    <dl className={ui.dl}>
      {rows.map((r) => (
        <div key={r.label}>
          <dt>{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
