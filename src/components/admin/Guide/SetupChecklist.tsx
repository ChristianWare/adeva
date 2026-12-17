"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SETUP, type SetupStepId } from "@/lib/admin/guide";
import { IconCheck } from "../icons";
import { useAdmin } from "../store";
import { Card } from "../ui";
import ui from "../ui.module.css";
import { useGuide } from "./Guide";
import styles from "./Guide.module.css";

/** "Get set up" on Today: five first steps, until they're all done.
 *  Connecting Square, the first event and the first website booking tick
 *  themselves off from real data (the sample bookings and events don't
 *  count). Any step can also be ticked by hand. */
export default function SetupChecklist() {
  const guide = useGuide();
  const { bookings, events } = useAdmin();
  const [square, setSquare] = useState(false);

  useEffect(() => {
    if (!guide) return;
    let live = true;
    fetch("/api/admin/square", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((got: { connection: unknown } | null) => {
        if (live && got?.connection) setSquare(true);
      })
      .catch(() => null);
    return () => {
      live = false;
    };
  }, [guide]);

  if (!guide) return null;

  const auto: Partial<Record<SetupStepId, boolean>> = {
    square,
    event: events.some((e) => e.saved),
    // A website booking: ones added here don't count.
    booking: bookings.some((b) => b.online && b.source === "Online"),
  };
  const steps = SETUP.map((s) => ({
    ...s,
    byData: Boolean(auto[s.id]),
    done: Boolean(auto[s.id]) || guide.setupDone.includes(s.id),
  }));
  const doneCount = steps.filter((s) => s.done).length;
  if (doneCount === steps.length) return null;

  return (
    <Card
      title='Get set up'
      action={
        <span className={styles.progressText}>
          {doneCount} of {steps.length} done
        </span>
      }
    >
      <div
        className={styles.progress}
        role='progressbar'
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={doneCount}
        aria-label='Setup progress'
      >
        <span style={{ width: `${(doneCount / steps.length) * 100}%` }} />
      </div>
      <ul className={styles.steps}>
        {steps.map((s) => (
          <li
            key={s.id}
            className={`${styles.stepRow} ${s.done ? styles.stepDone : ""}`}
          >
            <button
              type='button'
              className={styles.tick}
              aria-pressed={s.done}
              aria-label={
                s.done ? `${s.title}: done` : `Mark "${s.title}" as done`
              }
              // Steps done by real data stay ticked.
              disabled={s.byData}
              onClick={() => guide.tick(s.id, !s.done)}
            >
              {s.done && <IconCheck />}
            </button>
            <div className={styles.stepText}>
              <p className={ui.strong}>{s.title}</p>
              <p className={ui.muted}>{s.text}</p>
            </div>
            {!s.done && (
              <Link
                href={s.href}
                className={`${ui.btn} ${ui.ghost} ${styles.small}`}
                target={s.href.startsWith("/admin") ? undefined : "_blank"}
              >
                {s.link}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
