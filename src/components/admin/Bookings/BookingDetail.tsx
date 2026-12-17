"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PAY_METHODS,
  addDays,
  ageOf,
  atMs,
  endOf,
  flagsOf,
  freeTimes,
  lengthOf,
  money,
  owed,
  priceOf,
  shortDate,
  type PayMethod,
} from "@/lib/admin/data";
import { sessionById } from "@/lib/bookingConfig";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import { IconCheck, IconFile } from "../icons";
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
import TakePayment from "./TakePayment";

export default function BookingDetail({ id }: { id: string }) {
  const admin = useAdmin();
  const { bookings, timeOff, client, now, today, canSeeHealth } = admin;
  const b = bookings.find((x) => x.id === id);

  const [method, setMethod] = useState<PayMethod>("Card");
  const [note, setNote] = useState("");
  const [asking, setAsking] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [moving, setMoving] = useState(false);
  const [moveDay, setMoveDay] = useState("");
  const [moveTime, setMoveTime] = useState("");
  // Emailing the client about a change, and Dionna's own words for it.
  const [notify, setNotify] = useState(true);
  const [message, setMessage] = useState("");
  // On a cancel of a booking paid in full: send the rest back.
  const [refund, setRefund] = useState(true);
  // A change being saved, and why the last one couldn't be.
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ at: string; text: string } | null>(null);

  if (!b) {
    return (
      <div>
        <PageHead
          title={admin.ready ? "Booking not found" : "Loading…"}
          back={{ href: "/admin/bookings", text: "Bookings" }}
        />
        {admin.ready && (
          <p className={ui.empty}>
            This booking isn&apos;t here any more. Sample bookings added during
            a visit are cleared when the page is refreshed.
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
    ? freeTimes(moveDay, lengthOf(b), bookings, timeOff, b.id)
    : [];

  const reminders = [
    { label: "Confirmation", at: atMs(b.bookedOn, 12 * 60) },
    { label: "3 days before", at: start - 3 * 86_400_000 },
    { label: "1 day before", at: start - 86_400_000 },
    { label: "1 hour before", at: start - 3_600_000 },
  ];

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
        sub={
          <>
            {s.group} · {s.name}
          </>
        }
        back={{ href: "/admin/bookings", text: "Bookings" }}
      >
        <StatusPill status={b.status} />
      </PageHead>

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
                    ? "On Zoom. The link is made and sent once Zoom is connected."
                    : "In the studio. The full address goes out in the confirmation."}
                </dd>
              </div>
              {b.child ? (
                <div>
                  <dt>For</dt>
                  <dd>
                    {b.child.name}, {ageOf(b.child.dob, today)}.{" "}
                    {cl?.name.split(" ")[0]} stays in the room.
                  </dd>
                </div>
              ) : (
                cl?.child &&
                b.sessionId === "babies" && (
                  <div>
                    <dt>For</dt>
                    <dd>
                      {cl.child.name}, {ageOf(cl.child.dob, today)}.{" "}
                      {cl.name.split(" ")[0]} stays in the room.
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

            <div className={ui.formFoot}>
              {b.status === "confirmed" && !moving && !asking && (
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
              {b.status !== "confirmed" && !restoring && (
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
                  <Field
                    label='New time'
                    hint={
                      moveDay && times.length === 0
                        ? "Nothing open that day. Try another date."
                        : "Open times, with 15 minutes between sessions."
                    }
                  >
                    <select
                      className={ui.input}
                      value={moveTime}
                      disabled={times.length === 0}
                      onChange={(e) => setMoveTime(e.target.value)}
                    >
                      <option value=''>Choose a time</option>
                      {times.map((t) => (
                        <option key={t} value={t}>
                          {formatTime(t)}
                        </option>
                      ))}
                    </select>
                  </Field>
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
                    ) : (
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
                <div className={ui.todo}>
                  <span className={ui.todoText}>
                    <span className={ui.todoTitle}>
                      Intake &amp; consent form
                    </span>
                    <span className={ui.todoNote}>
                      {cl?.intakeSignedOn
                        ? `Signed ${shortDate(cl.intakeSignedOn, true)}`
                        : "Not signed yet"}
                    </span>
                  </span>
                  {cl?.intakeSignedOn && cl.online ? (
                    <a
                      href={`/forms/${cl.id}`}
                      target='_blank'
                      rel='noopener noreferrer'
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                    >
                      <IconFile /> View form
                    </a>
                  ) : cl?.intakeSignedOn ? (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                      onClick={() =>
                        admin.toast("Sample clients don't have a signed form")
                      }
                    >
                      <IconFile /> View form
                    </button>
                  ) : (
                    <span className={ui.btnRow}>
                      <button
                        type='button'
                        className={`${ui.btn} ${ui.small}`}
                        onClick={() => admin.toast("Form link sent again")}
                      >
                        Send link again
                      </button>
                      {cl && (
                        <button
                          type='button'
                          className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                          onClick={() => admin.markSigned(cl.id)}
                        >
                          Signed on paper
                        </button>
                      )}
                    </span>
                  )}
                </div>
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
            ) : (
              <Locked what='Session notes' />
            )}
          </Card>
        </div>

        <div className={`${ui.stack} ${ui.flat}`}>
          <Card
            title='Payment'
            order={2}
            action={
              b.receiptPath && (b.depositPaid > 0 || b.balance) ? (
                <a
                  href={b.receiptPath}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={ui.link}
                >
                  Receipt
                </a>
              ) : undefined
            }
          >
            <dl className={ui.dl}>
              <div>
                <dt>Session price</dt>
                <dd className={ui.strong}>{money(price)}</dd>
              </div>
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
                      {b.online ? "" : ` · ${shortDate(b.bookedOn)}`}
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

            {b.online && (
              <TakePayment b={b} first={first} email={cl?.email ?? ""} />
            )}

            {!b.online &&
              b.depositLinkSent &&
              b.depositPaid === 0 &&
              b.status === "confirmed" && (
                <div className={ui.formFoot}>
                  <div className={ui.btnRow}>
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.small}`}
                      onClick={() => admin.toast("Deposit link sent again")}
                    >
                      Send link again
                    </button>
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                      onClick={() => admin.payDeposit(b.id)}
                    >
                      Mark deposit paid
                    </button>
                  </div>
                </div>
              )}

            {!b.online &&
              due > 0 &&
              (b.status === "completed" || b.status === "confirmed") &&
              !(b.depositLinkSent && b.depositPaid === 0) && (
                <div style={{ marginTop: "2rem" }}>
                  <p className={ui.label} style={{ marginBottom: "1rem" }}>
                    How did they pay the {money(due)}?
                  </p>
                  <div className={ui.chips}>
                    {PAY_METHODS.map((m) => (
                      <button
                        key={m}
                        type='button'
                        className={`${ui.chip} ${method === m ? ui.chipOn : ""}`}
                        style={
                          method === m
                            ? undefined
                            : { backgroundColor: "var(--secondary4)" }
                        }
                        onClick={() => setMethod(m)}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  {emailChoice(`Email ${first} a thank-you receipt`, false)}
                  {errorFor("payment")}
                  <div className={ui.formFoot}>
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.green}`}
                      disabled={busy}
                      onClick={() =>
                        run("payment", () =>
                          admin.payBalance(b.id, method, {
                            notify: notify && canEmail,
                            message: "",
                          }),
                        )
                      }
                    >
                      <IconCheck /> Mark balance paid
                    </button>
                  </div>
                </div>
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
            {b.online ? (
              <ReminderRows b={b} hasEmail={canEmail} today={today} />
            ) : (
              <dl className={ui.dl}>
                {reminders.map((r) => (
                  <div key={r.label}>
                    <dt>{r.label}</dt>
                    <dd>
                      {b.status === "cancelled" && r.at > now
                        ? "Stopped"
                        : r.at <= now
                          ? "Email sent"
                          : "Email scheduled"}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <p className={ui.muted} style={{ marginTop: "1.6rem" }}>
              Text reminders start once the business number is registered.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
