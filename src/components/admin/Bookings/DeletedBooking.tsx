"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  endOf,
  goneOn,
  KEEP_DELETED_DAYS,
  money,
  priceOf,
  shortDate,
  type AdminBooking,
} from "@/lib/admin/data";
import { sessionById } from "@/lib/bookingConfig";
import { formatDay, formatTime, todayAZ } from "@/lib/bookingTimes";
import ConfirmDialog from "../ConfirmDialog/ConfirmDialog";
import { useAdmin } from "../store";
import { Card, PageHead } from "../ui";
import ui from "../ui.module.css";

/** A booking in Bookings > Deleted: what it was, when it goes for good,
 *  and putting it back or deleting it now. Nothing else can be done to it
 *  while it's deleted. */
export default function DeletedBooking({ b }: { b: AdminBooking }) {
  const admin = useAdmin();
  const router = useRouter();
  const cl = admin.client(b.clientId);
  const s = sessionById(b.sessionId)!;
  const deletedOn = todayAZ(new Date(b.deletedAt!));
  const paid = b.depositPaid + (b.balance ? priceOf(b) - b.depositPaid : 0);

  const [busy, setBusy] = useState<"restore" | "forever" | null>(null);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState("");

  const restore = async () => {
    setBusy("restore");
    setError("");
    const done = await admin.restoreBooking(b.id);
    setBusy(null);
    // Restored: the page shows the booking as usual.
    if (!done.ok) setError(done.error);
  };

  const forever = async () => {
    setBusy("forever");
    setAskError("");
    const done = await admin.deleteForever(b.id);
    setBusy(null);
    if (!done.ok) {
      setAskError(done.error);
      return;
    }
    setAsking(false);
    router.push("/admin/bookings");
  };

  return (
    <div>
      <PageHead
        title={cl?.name ?? "Booking"}
        sub={
          <>
            {s.group} · {s.name}
          </>
        }
        back={{ href: "/admin/bookings", text: "Bookings" }}
      >
        <span className={`${ui.pill} ${ui.deletedPill}`}>Deleted</span>
      </PageHead>

      <div className={ui.stack}>
        <Card title='This booking is deleted'>
          <p className={ui.muted}>
            Deleted {shortDate(deletedOn, true)}. It stays here until{" "}
            <span className={ui.strong}>
              {shortDate(goneOn(b.deletedAt!), true)}
            </span>{" "}
            ({KEEP_DELETED_DAYS} days), then it&apos;s deleted for good.
            Restoring it puts it back as it was, if the time is still free.
            Nobody is emailed either way.
          </p>
          {error && (
            <p className={ui.muted} role='alert' style={{ color: "#9b3b2a" }}>
              {error}
            </p>
          )}
          <div className={ui.formFoot}>
            <div className={ui.btnRow}>
              <button
                type='button'
                className={`${ui.btn} ${ui.green}`}
                disabled={busy !== null}
                onClick={restore}
              >
                {busy === "restore" ? "Restoring…" : "Restore booking"}
              </button>
              <button
                type='button'
                className={`${ui.btn} ${ui.danger}`}
                disabled={busy !== null}
                onClick={() => setAsking(true)}
              >
                Delete for good
              </button>
            </div>
          </div>
        </Card>

        <Card title='Session'>
          <dl className={ui.dl}>
            <div>
              <dt>When</dt>
              <dd>
                {formatDay(b.day, true)}, {formatTime(b.start)} to{" "}
                {formatTime(endOf(b))}
              </dd>
            </div>
            <div>
              <dt>Where</dt>
              <dd>{b.location === "zoom" ? "On Zoom" : "In the studio"}</dd>
            </div>
            <div>
              <dt>Booked</dt>
              <dd>
                {shortDate(b.bookedOn, true)} · {b.source}
              </dd>
            </div>
            <div>
              <dt>Paid</dt>
              <dd>
                {paid > 0
                  ? `${money(paid)} of ${money(priceOf(b))}`
                  : "Nothing paid"}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      {asking && (
        <ConfirmDialog
          title='Delete this booking for good?'
          confirm='Delete for good'
          busy={busy === "forever"}
          error={askError}
          onConfirm={forever}
          onCancel={() => {
            setAsking(false);
            setAskError("");
          }}
        >
          <p>
            <strong>
              {cl?.name ?? "This client"}&apos;s {s.group} session on{" "}
              {formatDay(b.day, true)}
            </strong>{" "}
            can&apos;t be restored after this.
          </p>
          {paid > 0 && (
            <p>
              <strong>{money(paid)} was paid.</strong> Nothing is refunded:
              refund it in Square if it should go back.
            </p>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
