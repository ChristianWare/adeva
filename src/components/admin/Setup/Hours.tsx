"use client";

import { useState } from "react";
import { shortDate } from "@/lib/admin/data";
import { formatTime } from "@/lib/bookingTimes";
import {
  AHEAD_CHOICES,
  GAP_CHOICES,
  hoursText,
  NOTICE_CHOICES,
  TIME_CHOICES,
  type StudioHours,
} from "@/lib/hours";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Setup.module.css";
import DateField from "../DateField/DateField";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Studio hours and time off. Saved hours change the times the booking
 *  page offers and the hours the website shows; time off blocks those
 *  days from online booking. Bookings already made are kept. */
export default function Hours() {
  const admin = useAdmin();
  const { timeOff, today, user } = admin;
  const owner = user.role === "owner";

  // Changes not saved yet. Until there are some, the saved hours show.
  const [edit, setEdit] = useState<StudioHours | null>(null);
  const h = edit ?? admin.hours;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const changed =
    edit !== null && JSON.stringify(h) !== JSON.stringify(admin.hours);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [label, setLabel] = useState("");
  const [adding, setAdding] = useState(false);
  const [offError, setOffError] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  const set = <K extends keyof StudioHours>(k: K, v: StudioHours[K]) => {
    setEdit({ ...h, [k]: v });
    setError("");
  };
  const flip = (d: number) =>
    set(
      "days",
      h.days.includes(d)
        ? h.days.filter((x) => x !== d)
        : [...h.days, d].sort((a, z) => a - z),
    );

  const save = async () => {
    setBusy(true);
    const done = await admin.saveHours(h);
    setBusy(false);
    if (done.ok) setEdit(null);
    else setError(done.error);
  };

  const add = async () => {
    if (!from || adding) return;
    setAdding(true);
    setOffError("");
    const done = await admin.addTimeOff({
      from,
      to: to && to >= from ? to : from,
      label: label.trim() || "Time off",
    });
    setAdding(false);
    if (!done.ok) {
      setOffError(done.error);
      return;
    }
    setFrom("");
    setTo("");
    setLabel("");
  };

  const remove = async (id: string) => {
    setRemoving(id);
    await admin.removeTimeOff(id);
    setRemoving(null);
  };

  const pick = (
    label: string,
    value: number,
    choices: number[],
    text: (n: number) => string,
    onPick: (n: number) => void,
    hint?: string,
    wide?: boolean,
  ) => (
    <Field label={label} hint={hint} wide={wide}>
      <select
        className={ui.input}
        value={value}
        onChange={(e) => onPick(Number(e.target.value))}
        disabled={!owner}
      >
        {choices.map((n) => (
          <option key={n} value={n}>
            {text(n)}
          </option>
        ))}
      </select>
    </Field>
  );

  return (
    <div>
      <PageHead
        title='Hours & time off'
        sub='When clients can book, and the days you’re away.'
      />

      <div className={ui.half}>
        <Card title='Studio hours'>
          <div className={ui.stack}>
            <div className={ui.field}>
              <span className={ui.label}>Open days</span>
              <div className={styles.days}>
                {DOW.map((d, i) => (
                  <button
                    key={d}
                    type='button'
                    className={`${styles.dayBtn} ${h.days.includes(i) ? styles.dayOn : ""}`}
                    aria-pressed={h.days.includes(i)}
                    disabled={!owner}
                    onClick={() => flip(i)}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className={ui.fields}>
              {pick(
                "First session starts",
                h.open,
                TIME_CHOICES,
                formatTime,
                (n) => set("open", n),
              )}
              {pick(
                "Last session ends by",
                h.close,
                TIME_CHOICES,
                formatTime,
                (n) => set("close", n),
              )}
              {pick(
                "Gap between sessions",
                h.gap,
                GAP_CHOICES,
                (m) => (m === 0 ? "None" : `${m} minutes`),
                (n) => set("gap", n),
              )}
              {pick(
                "Notice to book",
                h.noticeHours,
                NOTICE_CHOICES,
                (n) => `${n} hours`,
                (n) => set("noticeHours", n),
              )}
              {pick(
                "How far ahead",
                h.monthsAhead,
                AHEAD_CHOICES,
                (m) => `${m} month${m === 1 ? "" : "s"}`,
                (n) => set("monthsAhead", n),
                "How many months of the calendar clients can see.",
                true,
              )}
            </div>
          </div>
          <p className={ui.muted} style={{ marginTop: "1.6rem" }}>
            The website says: {h.days.length ? hoursText(h) : "no open days"}.
            Changing your hours doesn&apos;t move bookings already made.
          </p>
          {error && (
            <p className={ui.muted} role='alert' style={{ color: "#9b3b2a" }}>
              {error}
            </p>
          )}
          <div className={ui.formFoot}>
            {owner ? (
              <button
                type='button'
                className={ui.btn}
                disabled={busy || !changed}
                onClick={save}
              >
                {busy ? "Saving…" : "Save hours"}
              </button>
            ) : (
              <p className={ui.muted}>Only Dionna can change these.</p>
            )}
          </div>
        </Card>

        <Card title='Time off' count={timeOff.length}>
          {timeOff.length === 0 ? (
            <p className={ui.empty}>No time off planned.</p>
          ) : (
            <div>
              {timeOff.map((t) => (
                <div key={t.id} className={ui.todo}>
                  <span className={ui.todoText}>
                    <span className={ui.todoTitle}>{t.label}</span>
                    <span className={ui.todoNote}>
                      {t.from === t.to
                        ? shortDate(t.from, true)
                        : `${shortDate(t.from)} to ${shortDate(t.to, true)}`}
                    </span>
                  </span>
                  {owner && (
                    <button
                      type='button'
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                      disabled={removing === t.id}
                      onClick={() => remove(t.id)}
                    >
                      {removing === t.id ? "Removing…" : "Remove"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {owner && (
            <>
              <div className={ui.fields} style={{ marginTop: "2.4rem" }}>
                <DateField
                  label='From'
                  min={today}
                  value={from}
                  onChange={setFrom}
                />
                <DateField
                  label='To (optional)'
                  min={from || today}
                  value={to}
                  onChange={setTo}
                  optional
                />
                <Field label='What for (only you see this)' wide>
                  <input
                    className={ui.input}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder='Vacation, training, family'
                  />
                </Field>
              </div>
              {offError && (
                <p
                  className={ui.muted}
                  role='alert'
                  style={{ color: "#9b3b2a" }}
                >
                  {offError}
                </p>
              )}
              <div className={ui.formFoot}>
                <button
                  type='button'
                  className={`${ui.btn} ${ui.green}`}
                  disabled={!from || adding}
                  onClick={add}
                >
                  {adding ? "Saving…" : "Block these days"}
                </button>
              </div>
            </>
          )}
          <p className={ui.muted} style={{ marginTop: "1.6rem" }}>
            Clients can&apos;t book these days online. Bookings you already have
            on them stay, so move or cancel those yourself.
          </p>
        </Card>
      </div>
    </div>
  );
}
