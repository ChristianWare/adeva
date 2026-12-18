"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { goneOn, KEEP_DELETED_DAYS, shortDate } from "@/lib/admin/data";
import { todayAZ } from "@/lib/bookingTimes";
import ConfirmDialog from "../ConfirmDialog/ConfirmDialog";
import { useAdmin, type TrashIds } from "../store";
import ui from "../ui.module.css";
import styles from "./Trash.module.css";

/** At the top of a booking, client or event that's in Trash: when it goes
 *  for good, and Restore or Delete for good. Restored, the page shows it
 *  as usual; deleted for good, it's back to Trash. */
export default function InTrash({
  what,
  name,
  deletedAt,
  ids,
  restoreNote,
  forGoodNote,
}: {
  /** "booking", "client" or "event". */
  what: string;
  /** What it is, in the "Are you sure?" card. */
  name: ReactNode;
  deletedAt: string;
  ids: Partial<TrashIds>;
  /** What restoring brings back, under the dates. */
  restoreNote?: ReactNode;
  /** More for the "Delete for good?" card (what goes with it). */
  forGoodNote?: ReactNode;
}) {
  const admin = useAdmin();
  const router = useRouter();
  const [asking, setAsking] = useState<"restore" | "forever" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const close = () => {
    setAsking(null);
    setError("");
  };

  const go = async () => {
    if (!asking) return;
    setBusy(true);
    setError("");
    const done =
      asking === "restore"
        ? await admin.restore(ids)
        : await admin.deleteForGood(ids);
    setBusy(false);
    if (!done.ok) {
      setError(done.error);
      return;
    }
    const was = asking;
    setAsking(null);
    if (was === "forever") router.push("/admin/trash");
  };

  return (
    <section className={`${ui.card} ${styles.inTrash}`}>
      <div className={ui.cardHead}>
        <h2 className={ui.cardTitle}>This {what} is in Trash</h2>
      </div>
      <p className={ui.muted}>
        Moved to Trash {shortDate(todayAZ(new Date(deletedAt)), true)}. It stays
        there until{" "}
        <span className={ui.strong}>{shortDate(goneOn(deletedAt), true)}</span>{" "}
        ({KEEP_DELETED_DAYS} days), then it&apos;s deleted for good.
        {restoreNote ? <> {restoreNote}</> : null}
      </p>
      <div className={ui.formFoot}>
        <div className={ui.btnRow}>
          <button
            type='button'
            className={`${ui.btn} ${ui.green}`}
            onClick={() => setAsking("restore")}
          >
            Restore {what}
          </button>
          <button
            type='button'
            className={`${ui.btn} ${ui.danger}`}
            onClick={() => setAsking("forever")}
          >
            Delete for good
          </button>
        </div>
      </div>

      {asking === "restore" && (
        <ConfirmDialog
          title={`Restore this ${what}?`}
          confirm={`Restore ${what}`}
          cancel='Not now'
          busyText='Restoring…'
          safe
          busy={busy}
          error={error}
          onConfirm={go}
          onCancel={close}
        >
          <p>
            <strong>{name}</strong> comes out of Trash.
            {restoreNote ? <> {restoreNote}</> : null}
          </p>
          <p>Nobody is emailed.</p>
        </ConfirmDialog>
      )}
      {asking === "forever" && (
        <ConfirmDialog
          title={`Delete this ${what} for good?`}
          confirm='Delete for good'
          busy={busy}
          error={error}
          onConfirm={go}
          onCancel={close}
        >
          <p>
            <strong>{name}</strong> can&apos;t be restored after this.
          </p>
          {forGoodNote}
          <p>
            Any money paid stays in Payments and your accountant&apos;s
            spreadsheet.
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
