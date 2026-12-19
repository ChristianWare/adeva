"use client";

import { useState } from "react";
import { shortDate, spanText } from "@/lib/admin/data";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import {
  AHEAD_CHOICES,
  BLOCK_TIME_CHOICES,
  GAP_CHOICES,
  hoursText,
  NOTICE_CHOICES,
  TIME_CHOICES,
  type DayTimes,
  type StudioHours,
} from "@/lib/hours";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Setup.module.css";
import DateField from "../DateField/DateField";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
/** Rows read Monday first. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** Studio hours (each open day with its own times) and time off (whole
 *  days, or part of one day). Saved hours change the times the booking
 *  page offers and the hours the website shows; time off blocks those
 *  times from online booking. Bookings already made are kept. */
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
  // Part of a day: the day is `from`, between these times.
  const [part, setPart] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [adding, setAdding] = useState(false);
  const [offError, setOffError] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  const set = <K extends keyof StudioHours>(k: K, v: StudioHours[K]) => {
    setEdit({ ...h, [k]: v });
    setError("");
  };
  /** A day's times: its own, or the usual ones. */
  const timesFor = (d: number): DayTimes =>
    h.byDay[d] ?? { open: h.open, close: h.close };
  const setTimes = (d: number, k: keyof DayTimes, n: number) => {
    setEdit({ ...h, byDay: { ...h.byDay, [d]: { ...timesFor(d), [k]: n } } });
    setError("");
  };
  // A day turned on starts with the times of the open day before it.
  const flip = (d: number) => {
    if (h.days.includes(d)) {
      set(
        "days",
        h.days.filter((x) => x !== d),
      );
      return;
    }
    const open = WEEK.filter((x) => h.days.includes(x));
    const before = [...open]
      .reverse()
      .find((x) => WEEK.indexOf(x) < WEEK.indexOf(d));
    const like = before ?? open[0];
    setEdit({
      ...h,
      days: [...h.days, d].sort((a, z) => a - z),
      byDay: {
        ...h.byDay,
        [d]:
          like === undefined
            ? { open: h.open, close: h.close }
            : timesFor(like),
      },
    });
    setError("");
  };
  const openDays = WEEK.filter((d) => h.days.includes(d));
  const allSame = openDays.every(
    (d) =>
      timesFor(d).open === timesFor(openDays[0]).open &&
      timesFor(d).close === timesFor(openDays[0]).close,
  );
  const copyFirst = () => {
    const t = timesFor(openDays[0]);
    setEdit({
      ...h,
      byDay: Object.fromEntries(openDays.map((d) => [d, { ...t }])),
    });
    setError("");
  };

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
    const done = await admin.addTimeOff(
      part
        ? {
            from,
            to: from,
            label: label.trim() || "Time off",
            start: Number(start),
            end: Number(end),
          }
        : {
            from,
            to: to && to >= from ? to : from,
            label: label.trim() || "Time off",
          },
    );
    setAdding(false);
    if (!done.ok) {
      setOffError(done.error);
      return;
    }
    setFrom("");
    setTo("");
    setLabel("");
    setStart("");
    setEnd("");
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
            {openDays.length > 0 && (
              <div className={ui.field}>
                <span className={ui.label}>Hours each day</span>
                <span className={ui.hint}>
                  First session starts, and last session ends by.
                </span>
                <div className={styles.dayRows}>
                  {openDays.map((d) => (
                    <div key={d} className={styles.dayRow}>
                      <span className={styles.dayName}>{DAY_NAMES[d]}</span>
                      <select
                        className={ui.input}
                        aria-label={`${DAY_NAMES[d]}: first session starts`}
                        value={timesFor(d).open}
                        disabled={!owner}
                        onChange={(e) =>
                          setTimes(d, "open", Number(e.target.value))
                        }
                      >
                        {TIME_CHOICES.map((n) => (
                          <option key={n} value={n}>
                            {formatTime(n)}
                          </option>
                        ))}
                      </select>
                      <span className={styles.dayTo}>to</span>
                      <select
                        className={ui.input}
                        aria-label={`${DAY_NAMES[d]}: last session ends by`}
                        value={timesFor(d).close}
                        disabled={!owner}
                        onChange={(e) =>
                          setTimes(d, "close", Number(e.target.value))
                        }
                      >
                        {TIME_CHOICES.map((n) => (
                          <option key={n} value={n}>
                            {formatTime(n)}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                {owner && openDays.length > 1 && !allSame && (
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                    style={{ alignSelf: "flex-start" }}
                    onClick={copyFirst}
                  >
                    Use {DAY_NAMES[openDays[0]]}&apos;s hours for every day
                  </button>
                )}
              </div>
            )}
            <div className={ui.fields}>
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
                      {t.start !== undefined && t.end !== undefined
                        ? `${formatDay(t.from)}, ${spanText(t.start, t.end)}`
                        : t.from === t.to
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
              <div
                className={ui.chips}
                role='group'
                aria-label='How long'
                style={{ marginTop: "2.4rem" }}
              >
                {(
                  [
                    [false, "Whole days"],
                    [true, "Part of a day"],
                  ] as const
                ).map(([p, text]) => (
                  <button
                    key={text}
                    type='button'
                    className={`${ui.chip} ${part === p ? ui.chipOn : ""}`}
                    aria-pressed={part === p}
                    onClick={() => {
                      setPart(p);
                      setOffError("");
                    }}
                  >
                    {text}
                  </button>
                ))}
              </div>
              <div className={ui.fields} style={{ marginTop: "1.6rem" }}>
                {part ? (
                  <>
                    <DateField
                      label='Day'
                      min={today}
                      value={from}
                      onChange={setFrom}
                    />
                    <span />
                    {(
                      [
                        ["From", start, setStart],
                        ["To", end, setEnd],
                      ] as const
                    ).map(([text, value, setValue]) => (
                      <Field key={text} label={text}>
                        <select
                          className={ui.input}
                          value={value}
                          onChange={(e) => {
                            setValue(e.target.value);
                            setOffError("");
                          }}
                        >
                          <option value=''>Choose a time</option>
                          {BLOCK_TIME_CHOICES.map((n) => (
                            <option key={n} value={n}>
                              {formatTime(n)}
                            </option>
                          ))}
                        </select>
                      </Field>
                    ))}
                  </>
                ) : (
                  <>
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
                  </>
                )}
                <Field label='What for (only you see this)' wide>
                  <input
                    className={ui.input}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder={
                      part
                        ? "Meeting, appointment"
                        : "Vacation, training, family"
                    }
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
                  disabled={!from || adding || (part && (!start || !end))}
                  onClick={add}
                >
                  {adding
                    ? "Saving…"
                    : part
                      ? "Block this time"
                      : "Block these days"}
                </button>
              </div>
            </>
          )}
          <p className={ui.muted} style={{ marginTop: "1.6rem" }}>
            Clients can&apos;t book these times online. You still can, from Add
            booking. Bookings you already have then stay, so move or cancel
            those yourself.
          </p>
        </Card>
      </div>
    </div>
  );
}
