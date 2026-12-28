"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  addDays,
  ageOf,
  atMs,
  endOf,
  flagsOf,
  adminTimes,
  lengthOf,
  money,
  owed,
  priceOf,
  shortDate,
} from "@/lib/admin/data";
import { sessionById } from "@/lib/bookingConfig";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import ConfirmDialog from "../ConfirmDialog/ConfirmDialog";
import InTrash from "../Trash/InTrash";
import { IconCheck } from "../icons";
import { useAdmin, type Done } from "../store";
import {
  Card,
  Field,
  Flags,
  Locked,
  PageHead,
  StatusPill,
  Toggle,
} from "../ui";
import ui from "../ui.module.css";
import DateField from "../DateField/DateField";
import ReminderRows from "./ReminderRows";
import ItemHistory from "../History/ItemHistory";
import TimePick from "./TimePick";
import FormStatus from "../FormStatus";
import ReceiptPreview from "./ReceiptPreview";
import TakePayment from "./TakePayment";

export default function BookingDetail({ id }: { id: string }) {
  const admin = useAdmin();
  const { bookings, timeOff, hours, client, now, today, canSeeHealth } = admin;
  // In Trash, it shows the same, with Restore and Delete for good on top
  // and nothing else to change.
  const live = bookings.find((x) => x.id === id);
  const b = live ?? admin.deletedBookings.find((x) => x.id === id);
  const trashed = !live && Boolean(b?.deletedAt);

  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [moving, setMoving] = useState(false);
  const [moveDay, setMoveDay] = useState("");
  const [moveTime, setMoveTime] = useState("");
  // Who it's for: a child's name and date of birth, on the booking.
  const [naming, setNaming] = useState(false);
  const [childName, setChildName] = useState("");
  const [childDob, setChildDob] = useState("");
  // A different price for this one booking.
  const [pricing, setPricing] = useState(false);
  const [newPrice, setNewPrice] = useState("");
  const [priceWhy, setPriceWhy] = useState("");
  // Emailing the client about a change, and Dionna's own words for it.
  const [notify, setNotify] = useState(true);
  const [message, setMessage] = useState("");
  // On a cancel of a booking paid in full: send the rest back.
  const [refund, setRefund] = useState(true);
  // A change being saved, and why the last one couldn't be.
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ at: string; text: string } | null>(null);
  // Deleting: the "Are you sure?" card, then back to the list. (Next
  // keeps this page's state for when it's opened again, so nothing here
  // may hide the page afterwards.)
  const router = useRouter();
  const [askDelete, setAskDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const closeAsk = () => {
    setAskDelete(false);
    setDeleteError("");
  };

  if (!b) {
    return (
      <div>
        <PageHead
          title={admin.ready ? "Booking not found" : "Loading…"}
          back={{ href: "/admin/bookings", text: "Bookings" }}
        />
        {admin.ready && (
          <p className={ui.empty}>
            This booking couldn&apos;t be found. It may have been removed, or
            the link may be wrong.
          </p>
        )}
      </div>
    );
  }

  const cl = client(b.clientId);
  const s = sessionById(b.sessionId)!;
  const price = priceOf(b);
  const due = owed(b);
  const flags = flagsOf(cl);
  const start = atMs(b.day, b.start);
  const over = atMs(b.day, endOf(b)) < now;
  const times = moveDay
    ? adminTimes(moveDay, lengthOf(b), bookings, timeOff, hours, b.id)
    : [];

  const first = cl?.name.split(" ")[0] ?? "the client";
  const canEmail = Boolean(cl?.email);
  const opts = { notify: notify && canEmail, message: message.trim() };

  // Paid in full and cancelled: everything but the deposit can go back.
  // What came by card (through Square) goes back on its own; what was
  // paid in person is Dionna's to hand back.
  const paidTotal =
    b.depositPaid +
    (b.balance ? price - b.depositPaid : 0) -
    (b.refund?.amount ?? 0);
  const keep = s.deposit;
  const refundable = b.online ? Math.max(0, paidTotal - keep) : 0;
  const byCard =
    (b.balanceOnline ? price - b.depositPaid : 0) +
    (!b.depositMethod && b.depositPaid > keep ? b.depositPaid - keep : 0);
  const cardRefund = Math.min(refundable, byCard);
  const dayAhead = start - now >= 86_400_000;

  /** Runs a change; on success `after` tidies up, otherwise the reason
   *  shows in the card it came from. */
  const run = async (
    at: string,
    go: () => Promise<Done>,
    after?: () => void,
  ) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const result = await go();
    setBusy(false);
    if (result.ok) after?.();
    else setError({ at, text: result.error });
  };

  /** Opens one of the boxes that can email the client. */
  const open = (box: "cancel" | "move" | "restore") => {
    setAsking(box === "cancel");
    setMoving(box === "move");
    setRestoring(box === "restore");
    setNotify(true);
    setMessage("");
    setRefund(dayAhead);
    setError(null);
    if (box === "move") {
      setMoveDay("");
      setMoveTime("");
    }
  };

  const errorFor = (at: string) =>
    error?.at === at ? (
      <p className={ui.formError} role='alert'>
        {error.text}
      </p>
    ) : null;

  /** The "Email the client" switch, and a note to add when it's on. */
  const emailChoice = (title: string, withNote = true) =>
    canEmail ? (
      <div style={{ marginTop: "1.4rem" }}>
        <Toggle
          title={title}
          note={cl?.email}
          checked={notify}
          onChange={setNotify}
        />
        {withNote && notify && (
          <Field label='Add a note to the email (optional)'>
            <textarea
              className={ui.input}
              value={message}
              maxLength={1000}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`Anything you'd like ${first} to know`}
            />
          </Field>
        )}
      </div>
    ) : (
      <p className={ui.muted} style={{ marginTop: "1rem" }}>
        There&apos;s no email on file for {first}, so nothing is sent.
      </p>
    );

  // The owner can change the price until the balance is paid.
  const canPrice =
    admin.canSeeHealth &&
    !trashed &&
    !b.balance &&
    (b.status === "confirmed" || b.status === "completed");
  const openPricing = () => {
    setNewPrice(String(price));
    setPriceWhy("");
    setError(null);
    setPricing(true);
  };
  const typedPrice = /^\d{1,5}$/.test(newPrice.trim())
    ? Number(newPrice.trim())
    : null;

  const openNaming = () => {
    setChildName(b.child?.name ?? "");
    setChildDob(b.child?.dob ?? "");
    setError(null);
    setNaming(true);
  };

  const saveNote = () => {
    if (!note.trim()) return;
    void run(
      "notes",
      () => admin.addNote(b.id, note.trim()),
      () => setNote(""),
    );
  };

  return (
    <div>
      <PageHead
        title={cl?.name ?? "Booking"}
        note={trashed ? "(Currently in trash)" : undefined}
        sub={
          <>
            {s.group} · {s.name}
          </>
        }
        back={
          trashed
            ? { href: "/admin/trash", text: "Trash" }
            : { href: "/admin/bookings", text: "Bookings" }
        }
      >
        <StatusPill status={b.status} />
      </PageHead>

      {trashed && b.deletedAt && (
        <div style={{ marginBottom: "2rem" }}>
          <InTrash
            what='booking'
            name={`${cl?.name ?? "This client"}'s ${s.group} session on ${formatDay(b.day, true)}`}
            deletedAt={b.deletedAt}
            ids={{ bookings: [b.id] }}
            restoreNote={
              <>
                It goes back on your calendar at the same time, if that time is
                still free.
                {cl?.deletedAt
                  ? ` ${cl.name} is in Trash too, and comes back with it.`
                  : ""}
              </>
            }
          />
        </div>
      )}

      {askDelete && (
        <ConfirmDialog
          title='Move this booking to Trash?'
          confirm='Move to Trash'
          busyText='Moving…'
          busy={deleting}
          error={deleteError}
          onConfirm={async () => {
            setDeleting(true);
            setDeleteError("");
            const done = await admin.trash({ bookings: [b.id] });
            setDeleting(false);
            if (!done.ok) {
              setDeleteError(done.error);
              return;
            }
            setAskDelete(false);
            router.push("/admin/bookings");
          }}
          onCancel={closeAsk}
        >
          <p>
            <strong>
              {cl?.name ?? "This client"}&apos;s {s.group} session on{" "}
              {formatDay(b.day, true)} at {formatTime(b.start)}
            </strong>{" "}
            moves to Trash, and its time opens up on the website. You can
            restore it from Trash for 30 days, then it&apos;s deleted for good.
          </p>
          {b.status === "confirmed" && !over && (
            <p>
              <strong>This session is still coming up.</strong> It isn&apos;t
              cancelled or refunded.
            </p>
          )}
          {paidTotal > 0 && (
            <p>
              <strong>{money(paidTotal)} was paid.</strong> It stays in
              Payments. Deleting doesn&apos;t refund it: cancel the booking
              instead, or refund it in Square.
            </p>
          )}
          <p>
            {cl ? `${first} isn't emailed, and stays` : "The client stays"} in
            Clients with their form.
          </p>
        </ConfirmDialog>
      )}

      <div className={ui.cols}>
        <div className={`${ui.stack} ${ui.flat}`}>
          <Card title='Session' order={1}>
            <dl className={ui.dl}>
              <div>
                <dt>When</dt>
                <dd>
                  {formatDay(b.day, true)}, {formatTime(b.start)} to{" "}
                  {formatTime(endOf(b))}
                </dd>
              </div>
              <div>
                <dt>Length</dt>
                <dd>{s.lengthLabel}</dd>
              </div>
              <div>
                <dt>Where</dt>
                <dd>
                  {b.location === "zoom"
                    ? "On Zoom. Their emails have your Zoom link from Settings (Studio & Zoom)."
                    : "In the studio. The full address goes out in the confirmation."}
                </dd>
              </div>
              {b.child ? (
                <div>
                  <dt>For</dt>
                  <dd>
                    {b.child.name}
                    {b.child.dob ? `, ${ageOf(b.child.dob, today)}` : ""}.{" "}
                    {cl?.name.split(" ")[0]} stays in the room.
                    {!trashed && !naming && (
                      <>
                        {" "}
                        <button
                          type='button'
                          className={ui.link}
                          onClick={openNaming}
                        >
                          Change
                        </button>
                      </>
                    )}
                  </dd>
                </div>
              ) : cl?.child && b.sessionId === "babies" ? (
                <div>
                  <dt>For</dt>
                  <dd>
                    {cl.child.name}, {ageOf(cl.child.dob, today)}.{" "}
                    {cl.name.split(" ")[0]} stays in the room.
                  </dd>
                </div>
              ) : (
                !trashed && (
                  <div>
                    <dt>For</dt>
                    <dd>
                      {cl?.name ?? "The client"}
                      {!naming && (
                        <>
                          {" "}
                          <button
                            type='button'
                            className={ui.link}
                            onClick={openNaming}
                          >
                            It&apos;s for a child
                          </button>
                        </>
                      )}
                    </dd>
                  </div>
                )
              )}
              <div>
                <dt>Booked</dt>
                <dd>
                  {shortDate(b.bookedOn, true)} · {b.source}
                  {b.testMode ? " · Square test card" : ""}
                  {b.receiptUrl && (
                    <>
                      {" · "}
                      <a href={b.receiptUrl} target='_blank' rel='noopener noreferrer'>
                        Square receipt
                      </a>
                    </>
                  )}
                </dd>
              </div>
              {b.cancelledOn && (
                <div>
                  <dt>Cancelled</dt>
                  <dd>{shortDate(b.cancelledOn, true)}</dd>
                </div>
              )}
            </dl>

            {naming && (
              <div className={ui.noteItem}>
                <small>Who this session is for</small>
                <div className={ui.fields} style={{ marginTop: "1rem" }}>
                  <Field
                    label='Child’s name'
                    hint={`Shows on your calendar and in ${first}'s emails. ${first} stays the client, as the parent.`}
                  >
                    <input
                      className={ui.input}
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      autoComplete='off'
                    />
                  </Field>
                  <Field label='Child’s date of birth (optional)'>
                    <input
                      className={ui.input}
                      type='date'
                      max={today}
                      value={childDob}
                      onChange={(e) => setChildDob(e.target.value)}
                    />
                  </Field>
                </div>
                {errorFor("child")}
                <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
                  <button
                    type='button'
                    className={ui.btn}
                    disabled={!childName.trim() || busy}
                    onClick={() =>
                      run(
                        "child",
                        () =>
                          admin.setChild(b.id, {
                            name: childName.trim(),
                            dob: childDob,
                          }),
                        () => setNaming(false),
                      )
                    }
                  >
                    {busy ? "Saving…" : "Save"}
                  </button>
                  {b.child && (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost}`}
                      disabled={busy}
                      onClick={() =>
                        run(
                          "child",
                          () => admin.setChild(b.id, null),
                          () => setNaming(false),
                        )
                      }
                    >
                      Not for a child
                    </button>
                  )}
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    onClick={() => setNaming(false)}
                  >
                    Never mind
                  </button>
                </div>
              </div>
            )}

            <div className={ui.formFoot}>
              {!trashed && b.status === "confirmed" && !moving && !asking && (
                <div className={ui.btnRow}>
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.green}`}
                    disabled={busy}
                    onClick={() =>
                      run("session", () => admin.setStatus(b.id, "completed"))
                    }
                  >
                    <IconCheck /> Mark as done
                  </button>
                  {over && (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost}`}
                      disabled={busy}
                      onClick={() =>
                        run("session", () => admin.setStatus(b.id, "no-show"))
                      }
                    >
                      No-show
                    </button>
                  )}
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    onClick={() => open("move")}
                  >
                    Reschedule
                  </button>
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    onClick={() => open("cancel")}
                  >
                    Cancel booking
                  </button>
                </div>
              )}
              {!trashed && b.status !== "confirmed" && !restoring && (
                <div className={ui.btnRow}>
                  {/* Sessions count as done on their own, so a no-show is
                      marked afterwards. */}
                  {b.status === "completed" && (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost}`}
                      disabled={busy}
                      onClick={() =>
                        run("session", () => admin.setStatus(b.id, "no-show"))
                      }
                    >
                      No-show
                    </button>
                  )}
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    disabled={busy}
                    onClick={() =>
                      b.status === "cancelled"
                        ? open("restore")
                        : run("session", () =>
                            admin.setStatus(b.id, "confirmed"),
                          )
                    }
                  >
                    {b.status === "completed"
                      ? "Undo: not done yet"
                      : "Restore booking"}
                  </button>
                </div>
              )}
            </div>
            {!asking && !moving && !restoring && errorFor("session")}

            {asking && (
              <div className={ui.noteItem}>
                <small>Cancel this booking?</small>
                {b.depositPaid > 0
                  ? "The deposit is kept, per the policy. "
                  : ""}
                The time opens up on your website again.
                {cardRefund > 0 && (
                  <div style={{ marginTop: "1.4rem" }}>
                    <Toggle
                      title={`Refund ${money(cardRefund)} to their card`}
                      note={`Everything except the ${money(keep)} deposit, per the policy for sessions paid in full${dayAhead ? "" : ". It's within 24 hours, so the policy says no refund: your call"}.`}
                      checked={refund}
                      onChange={setRefund}
                    />
                  </div>
                )}
                {refundable > cardRefund && (
                  <p className={ui.muted} style={{ marginTop: "1rem" }}>
                    {money(refundable - cardRefund)} was paid in person. If you
                    refund it, hand it back yourself.
                  </p>
                )}
                {emailChoice(`Email ${first} that it's cancelled`)}
                {errorFor("session")}
                <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
                  <button
                    type='button'
                    className={ui.btn}
                    disabled={busy}
                    onClick={() =>
                      run(
                        "session",
                        () =>
                          admin.setStatus(b.id, "cancelled", {
                            ...opts,
                            refund: refund && cardRefund > 0,
                          }),
                        () => setAsking(false),
                      )
                    }
                  >
                    {busy ? "Cancelling…" : "Yes, cancel it"}
                  </button>
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    onClick={() => setAsking(false)}
                  >
                    Keep it
                  </button>
                </div>
              </div>
            )}

            {restoring && (
              <div className={ui.noteItem}>
                <small>Restore this booking?</small>
                It goes back on your calendar at the same time, if that time is
                still free.
                {emailChoice(`Email ${first} that it's back on`)}
                {errorFor("session")}
                <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
                  <button
                    type='button'
                    className={ui.btn}
                    disabled={busy}
                    onClick={() =>
                      run(
                        "session",
                        () => admin.setStatus(b.id, "confirmed", opts),
                        () => setRestoring(false),
                      )
                    }
                  >
                    {busy ? "Restoring…" : "Yes, restore it"}
                  </button>
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    onClick={() => setRestoring(false)}
                  >
                    Never mind
                  </button>
                </div>
              </div>
            )}

            {moving && (
              <div className={ui.noteItem}>
                <small>Move to a new time</small>
                <div className={ui.fields} style={{ marginTop: "1rem" }}>
                  <DateField
                    label='New date'
                    min={addDays(today, 1)}
                    value={moveDay}
                    onChange={(d) => {
                      setMoveDay(d);
                      setMoveTime("");
                    }}
                  />
                  <TimePick
                    label='New time'
                    hint={
                      hours.gap
                        ? `Free times, keeping ${hours.gap} minutes between sessions.`
                        : "Free times."
                    }
                    day={moveDay}
                    choices={times}
                    value={moveTime}
                    onChange={setMoveTime}
                  />
                </div>
                {emailChoice(`Email ${first} the new time`)}
                {errorFor("session")}
                <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
                  <button
                    type='button'
                    className={ui.btn}
                    disabled={!moveDay || !moveTime || busy}
                    onClick={() =>
                      run(
                        "session",
                        () =>
                          admin.reschedule(
                            b.id,
                            moveDay,
                            Number(moveTime),
                            opts,
                          ),
                        () => setMoving(false),
                      )
                    }
                  >
                    {busy ? "Moving…" : "Move booking"}
                  </button>
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    onClick={() => setMoving(false)}
                  >
                    Never mind
                  </button>
                </div>
              </div>
            )}
          </Card>

          <Card title='Health & forms' order={3}>
            {canSeeHealth ? (
              <div className={ui.stack}>
                {flags.length > 0 ? (
                  <div className={ui.stack} style={{ gap: "1.2rem" }}>
                    <Flags items={flags} />
                    {b.flagsReviewed ? (
                      <p className={ui.muted}>
                        <IconCheck /> You&apos;ve reviewed these for this
                        session.
                      </p>
                    ) : trashed ? null : (
                      <div>
                        <button
                          type='button'
                          className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                          disabled={busy}
                          onClick={() =>
                            run("health", () => admin.markReviewed(b.id))
                          }
                        >
                          Mark as reviewed
                        </button>
                        {errorFor("health")}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className={ui.muted}>
                    Nothing checked on the health form.
                  </p>
                )}
                {b.clientNote && (
                  <p className={ui.quote}>&ldquo;{b.clientNote}&rdquo;</p>
                )}
                {(cl?.medications || cl?.allergies) && (
                  <dl className={ui.dl}>
                    {cl.medications && (
                      <div>
                        <dt>Medications</dt>
                        <dd>{cl.medications}</dd>
                      </div>
                    )}
                    {cl.allergies && (
                      <div>
                        <dt>Allergies</dt>
                        <dd>{cl.allergies}</dd>
                      </div>
                    )}
                  </dl>
                )}
                <FormStatus client={cl} bookingId={b.id} />
              </div>
            ) : (
              <Locked what='Health details and signed forms' />
            )}
          </Card>

          <Card title='Private notes' order={4}>
            {canSeeHealth ? (
              <>
                {b.notes.length > 0 && (
                  <div className={ui.notes}>
                    {b.notes.map((n, i) => (
                      <p key={i} className={ui.noteItem}>
                        <small>{shortDate(n.on, true)}</small>
                        {n.text}
                      </p>
                    ))}
                  </div>
                )}
                {trashed ? (
                  b.notes.length === 0 && <p className={ui.muted}>No notes.</p>
                ) : (
                  <>
                <Field label='Add a note' hint='Only you can see these.'>
                  <textarea
                    className={ui.input}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder='Anything to remember for next time'
                  />
                </Field>
                {errorFor("notes")}
                <div className={ui.formFoot}>
                  <button
                    type='button'
                    className={ui.btn}
                    disabled={!note.trim() || busy}
                    onClick={saveNote}
                  >
                    Save note
                  </button>
                </div>
                  </>
                )}
              </>
            ) : (
              <Locked what='Session notes' />
            )}
          </Card>
        </div>

        <div className={`${ui.stack} ${ui.flat}`}>
          <Card title='Payment' order={2}>
            <dl className={ui.dl}>
              <div>
                <dt>Session price</dt>
                <dd className={ui.strong}>
                  {b.discount
                    ? `${money(price)} with ${b.discount.code} (−${money(b.discount.amount)}, usually ${money(price + b.discount.amount)})`
                    : price === 0
                      ? `No charge (usually ${money(s.price)})`
                      : price !== s.price
                        ? `${money(price)} (usually ${money(s.price)})`
                        : money(price)}
                  {canPrice && !pricing && (
                    <>
                      {" "}
                      <button
                        type='button'
                        className={ui.link}
                        onClick={openPricing}
                      >
                        Change
                      </button>
                    </>
                  )}
                </dd>
              </div>
              {price > 0 && (
              <>
              <div>
                <dt>
                  {b.depositPaid > 0 && b.depositPaid >= price
                    ? "Paid in full"
                    : "Deposit"}
                </dt>
                <dd>
                  {b.depositPaid > 0 ? (
                    <>
                      {money(b.depositPaid)} ·{" "}
                      {b.depositMethod ?? "card through Square"}
                    </>
                  ) : b.depositLinkSent ? (
                    "Link sent, not paid yet"
                  ) : (
                    "Nothing paid yet"
                  )}
                </dd>
              </div>
              <div>
                <dt>Balance</dt>
                <dd>
                  {b.balance ? (
                    <>
                      {money(price - b.depositPaid)} · {b.balance.method}
                      {b.balanceOnline ? " through Square" : ""} ·{" "}
                      {shortDate(b.balance.on)}
                    </>
                  ) : b.status === "cancelled" || b.status === "no-show" ? (
                    b.depositPaid > 0 ? (
                      "None. The deposit is kept, per the policy."
                    ) : (
                      "None"
                    )
                  ) : due > 0 ? (
                    <span className={ui.strong}>
                      {money(due)} due at the visit
                    </span>
                  ) : (
                    "Nothing left to pay"
                  )}
                </dd>
              </div>
              </>
              )}
              {b.refund && (
                <div>
                  <dt>Refunded</dt>
                  <dd>
                    {money(b.refund.amount)} to their card ·{" "}
                    {shortDate(b.refund.on)}
                  </dd>
                </div>
              )}
            </dl>

            {pricing && canPrice && (
              <div className={ui.noteItem} style={{ marginTop: "1.6rem" }}>
                <small>A different price for this booking</small>
                <div className={ui.fields} style={{ marginTop: "1rem" }}>
                  <Field
                    label='New price ($)'
                    hint={
                      b.depositPaid > 0
                        ? `${first} has paid ${money(b.depositPaid)} so far, so it can't be less than that.`
                        : "Whole dollars. The usual price stays the same for everyone else."
                    }
                  >
                    <input
                      className={ui.input}
                      inputMode='numeric'
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      autoComplete='off'
                    />
                  </Field>
                  <Field
                    label='Reason (optional)'
                    hint={`Only you see this, in the booking's history. ${first} isn't emailed about the change.`}
                  >
                    <input
                      className={ui.input}
                      value={priceWhy}
                      maxLength={200}
                      onChange={(e) => setPriceWhy(e.target.value)}
                      autoComplete='off'
                    />
                  </Field>
                </div>
                {b.payLink && (
                  <p style={{ marginTop: "1.2rem" }}>
                    The {money(b.payLink.amount)} payment link you made will
                    stop working. Send a new one after you save.
                  </p>
                )}
                {errorFor("price")}
                <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
                  <button
                    type='button'
                    className={ui.btn}
                    disabled={
                      typedPrice === null || typedPrice === price || busy
                    }
                    onClick={() =>
                      run(
                        "price",
                        () =>
                          admin.setPrice(b.id, typedPrice!, priceWhy.trim()),
                        () => setPricing(false),
                      )
                    }
                  >
                    {busy
                      ? "Saving…"
                      : typedPrice !== null && typedPrice !== price
                        ? `Change to ${money(typedPrice)}`
                        : "Change the price"}
                  </button>
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    onClick={() => setPricing(false)}
                  >
                    Never mind
                  </button>
                </div>
              </div>
            )}

            {!trashed && (
              <TakePayment b={b} first={first} email={cl?.email ?? ""} />
            )}

            {/* Once nothing is owed: the receipt, and its PDF. */}
            {due === 0 && paidTotal > 0 && b.receiptPath && (
              <ReceiptPreview path={b.receiptPath} />
            )}
          </Card>

          {cl && (
            <Card
              order={5}
              title='Client'
              action={
                <Link href={`/admin/clients/${cl.id}`} className={ui.link}>
                  Open client
                </Link>
              }
            >
              <dl className={ui.dl}>
                <div>
                  <dt>Name</dt>
                  <dd>{cl.name}</dd>
                </div>
                <div>
                  <dt>Mobile</dt>
                  <dd>{cl.phone}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{cl.email}</dd>
                </div>
                <div>
                  <dt>Visits</dt>
                  <dd>
                    {
                      bookings.filter(
                        (x) => x.clientId === cl.id && x.status === "completed",
                      ).length
                    }{" "}
                    finished
                  </dd>
                </div>
              </dl>
            </Card>
          )}

          <Card title='Reminders' order={6}>
            <ReminderRows b={b} hasEmail={canEmail} today={today} />
            <p className={ui.muted} style={{ marginTop: "1.6rem" }}>
              Text reminders start once the business number is registered.
            </p>
          </Card>

          <ItemHistory
            area='booking'
            id={b.id}
            stamp={JSON.stringify(b)}
            order={6}
          />
        </div>
      </div>

      {/* At the very bottom, away from the everyday buttons. */}
      {!trashed && admin.canSeeHealth && (
      <div className={ui.deleteRow}>
        <button
          type='button'
          className={`${ui.btn} ${ui.danger}`}
          onClick={() => setAskDelete(true)}
        >
          Delete booking
        </button>
      </div>
      )}
    </div>
  );
}
