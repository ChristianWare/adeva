"use client";

import { useState } from "react";
import { shortDate } from "@/lib/admin/data";
import { HOURS } from "@/lib/bookingConfig";
import { formatTime } from "@/lib/bookingTimes";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Setup.module.css";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIMES = Array.from({ length: 29 }, (_, i) => 7 * 60 + i * 30);

export default function Hours() {
  const { timeOff, addTimeOff, removeTimeOff, toast, today } = useAdmin();
  const [days, setDays] = useState<number[]>(HOURS.days);
  const [open, setOpen] = useState(String(HOURS.open));
  const [close, setClose] = useState(String(HOURS.close));
  const [gap, setGap] = useState("15");
  const [notice, setNotice] = useState(String(HOURS.noticeHours));
  const [ahead, setAhead] = useState(String(HOURS.monthsAhead));
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [label, setLabel] = useState("");

  const flip = (d: number) =>
    setDays((list) =>
      list.includes(d) ? list.filter((x) => x !== d) : [...list, d].sort(),
    );

  const add = () => {
    if (!from) return;
    addTimeOff({
      from,
      to: to && to >= from ? to : from,
      label: label.trim() || "Time off",
    });
    setFrom("");
    setTo("");
    setLabel("");
  };

  return (
    <div>
      <PageHead
        title='Hours & time off'
        sub='When clients can book, and the days you’re away.'
      >
        <button
          type='button'
          className={ui.btn}
          onClick={() => toast("Saved for this preview")}
        >
          Save changes
        </button>
      </PageHead>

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
                    className={`${styles.dayBtn} ${days.includes(i) ? styles.dayOn : ""}`}
                    aria-pressed={days.includes(i)}
                    onClick={() => flip(i)}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className={ui.fields}>
              <Field label='First session starts'>
                <select
                  className={ui.input}
                  value={open}
                  onChange={(e) => setOpen(e.target.value)}
                >
                  {TIMES.map((t) => (
                    <option key={t} value={t}>
                      {formatTime(t)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label='Last session ends by'>
                <select
                  className={ui.input}
                  value={close}
                  onChange={(e) => setClose(e.target.value)}
                >
                  {TIMES.map((t) => (
                    <option key={t} value={t}>
                      {formatTime(t)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label='Gap between sessions'>
                <select
                  className={ui.input}
                  value={gap}
                  onChange={(e) => setGap(e.target.value)}
                >
                  {[0, 15, 30, 45, 60].map((m) => (
                    <option key={m} value={m}>
                      {m === 0 ? "None" : `${m} minutes`}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label='Notice to book'>
                <select
                  className={ui.input}
                  value={notice}
                  onChange={(e) => setNotice(e.target.value)}
                >
                  {[12, 24, 48, 72].map((h) => (
                    <option key={h} value={h}>
                      {h} hours
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label='How far ahead'
                hint='How many months of the calendar clients can see.'
                wide
              >
                <select
                  className={ui.input}
                  value={ahead}
                  onChange={(e) => setAhead(e.target.value)}
                >
                  {[1, 2, 3, 6].map((m) => (
                    <option key={m} value={m}>
                      {m} month{m === 1 ? "" : "s"}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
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
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                    onClick={() => removeTimeOff(t.id)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className={ui.fields} style={{ marginTop: "2.4rem" }}>
            <Field label='From'>
              <input
                type='date'
                className={ui.input}
                min={today}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </Field>
            <Field label='To (optional)'>
              <input
                type='date'
                className={ui.input}
                min={from || today}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </Field>
            <Field label='What for (only you see this)' wide>
              <input
                className={ui.input}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder='Vacation, training, family'
              />
            </Field>
          </div>
          <div className={ui.formFoot}>
            <button
              type='button'
              className={`${ui.btn} ${ui.green}`}
              disabled={!from}
              onClick={add}
            >
              Block these days
            </button>
          </div>
          <p className={ui.muted} style={{ marginTop: "1.6rem" }}>
            Busy times on your Google Calendar will block booking too, once
            it&apos;s connected.
          </p>
        </Card>
      </div>
    </div>
  );
}
