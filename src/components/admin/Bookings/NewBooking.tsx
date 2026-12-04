"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addDays, freeTimes, isOff, money } from "@/lib/admin/data";
import {
  HOURS,
  SESSIONS,
  sessionById,
  type SessionId,
} from "@/lib/bookingConfig";
import { formatDay, formatTime, weekday } from "@/lib/bookingTimes";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";

type Deposit = "link" | "paid" | "skip";

/** For bookings that come in by text or in person. */
export default function NewBooking() {
  const admin = useAdmin();
  const { clients, bookings, timeOff, today } = admin;
  const router = useRouter();

  const [who, setWho] = useState("new");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [hadFirst, setHadFirst] = useState(false);
  const [sessionId, setSessionId] = useState<SessionId>("bio-first");
  const [location, setLocation] = useState<"studio" | "zoom">("studio");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [deposit, setDeposit] = useState<Deposit>("link");
  const [note, setNote] = useState("");

  const s = sessionById(sessionId)!;
  const zoom = Boolean(s.zoom) && location === "zoom";
  const times = day ? freeTimes(day, s.length, bookings, timeOff) : [];
  const dayHint = !day
    ? "Open days are Wednesday to Friday."
    : isOff(day, timeOff)
      ? "That day is blocked as time off."
      : !HOURS.days.includes(weekday(day))
        ? "The studio is closed that day."
        : times.length === 0
          ? "That day is full."
          : `${formatDay(day, true)}: ${times.length} open time${times.length === 1 ? "" : "s"}.`;

  const ready =
    Boolean(day && time) &&
    (who !== "new" || Boolean(name.trim() && phone.trim()));

  const save = () => {
    if (!ready) return;
    const clientId =
      who === "new"
        ? admin.addClient({
            name: name.trim(),
            email: email.trim() || "No email yet",
            phone: phone.trim(),
            since: today,
            goals: [],
            conditions: [],
            alsoListed: [],
            priorFirstSession: hadFirst,
          })
        : who;
    const up = zoom ? s.price : s.deposit;
    admin.addBooking({
      clientId,
      sessionId,
      day,
      start: Number(time),
      location: zoom ? "zoom" : "studio",
      status: "confirmed",
      bookedOn: today,
      source: "Added by Dionna",
      depositPaid: deposit === "paid" ? up : 0,
      depositLinkSent: deposit === "link",
      notes: note.trim() ? [{ on: today, text: note.trim() }] : [],
    });
    admin.toast(
      deposit === "link"
        ? "Booking added · deposit link sent"
        : "Booking added",
    );
    router.push("/admin/bookings");
  };

  return (
    <div>
      <PageHead
        title='Add a booking'
        sub='For bookings that come in by text or in person.'
        back={{ href: "/admin/bookings", text: "Bookings" }}
      />

      <div className={ui.cols}>
        <div className={ui.stack}>
          <Card title='Client'>
            <div className={ui.fields}>
              <Field label='Who is it for?' wide>
                <select
                  className={ui.input}
                  value={who}
                  onChange={(e) => setWho(e.target.value)}
                >
                  <option value='new'>A new client</option>
                  {[...clients]
                    .sort((a, z) => a.name.localeCompare(z.name))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </Field>
              {who === "new" && (
                <>
                  <Field label='Full name'>
                    <input
                      className={ui.input}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete='off'
                    />
                  </Field>
                  <Field label='Mobile phone'>
                    <input
                      className={ui.input}
                      type='tel'
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      autoComplete='off'
                    />
                  </Field>
                  <Field
                    label='Email (optional)'
                    hint='The deposit link and intake form go here.'
                    wide
                  >
                    <input
                      className={ui.input}
                      type='email'
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete='off'
                    />
                  </Field>
                  <label className={`${ui.toggle} ${ui.wide}`}>
                    <span className={ui.toggleText}>
                      Has already had a first session
                      <small>
                        Lets them book Biomagnetic follow-ups online.
                      </small>
                    </span>
                    <input
                      type='checkbox'
                      checked={hadFirst}
                      onChange={(e) => setHadFirst(e.target.checked)}
                    />
                    <span className={ui.switch} aria-hidden='true' />
                  </label>
                </>
              )}
            </div>
          </Card>

          <Card title='Session'>
            <div className={ui.fields}>
              <Field label='Session' wide>
                <select
                  className={ui.input}
                  value={sessionId}
                  onChange={(e) => {
                    setSessionId(e.target.value as SessionId);
                    setTime("");
                  }}
                >
                  {SESSIONS.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.group}: {x.name} ({x.lengthLabel.toLowerCase()})
                    </option>
                  ))}
                </select>
              </Field>
              {s.zoom && (
                <Field label='Where' wide>
                  <select
                    className={ui.input}
                    value={location}
                    onChange={(e) =>
                      setLocation(e.target.value as "studio" | "zoom")
                    }
                  >
                    <option value='studio'>In the studio</option>
                    <option value='zoom'>On Zoom</option>
                  </select>
                </Field>
              )}
              <Field label='Date' hint={dayHint}>
                <input
                  type='date'
                  className={ui.input}
                  min={addDays(today, 0)}
                  value={day}
                  onChange={(e) => {
                    setDay(e.target.value);
                    setTime("");
                  }}
                />
              </Field>
              <Field
                label='Time'
                hint='You can book inside the 24-hour notice; clients can’t.'
              >
                <select
                  className={ui.input}
                  value={time}
                  disabled={times.length === 0}
                  onChange={(e) => setTime(e.target.value)}
                >
                  <option value=''>Choose a time</option>
                  {times.map((t) => (
                    <option key={t} value={t}>
                      {formatTime(t)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label='Note for yourself (optional)' wide>
                <textarea
                  className={ui.input}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </Field>
            </div>
          </Card>
        </div>

        <div className={ui.stack}>
          <Card title='Deposit'>
            <p className={ui.muted} style={{ marginBottom: "1.6rem" }}>
              {zoom
                ? `Zoom sessions are paid in full: ${money(s.price)}.`
                : `${money(s.deposit)} deposit toward the ${money(s.price)} session.`}
            </p>
            <div className={ui.stack} style={{ gap: "0.8rem" }}>
              {(
                [
                  [
                    "link",
                    "Send a payment link",
                    "By email. The time is held for them.",
                  ],
                  [
                    "paid",
                    "Already paid",
                    "You took it by card, cash or Zelle.",
                  ],
                  [
                    "skip",
                    "No deposit this time",
                    "The full price is due at the visit.",
                  ],
                ] as [Deposit, string, string][]
              ).map(([key, title, sub]) => (
                <label key={key} className={ui.toggle}>
                  <span className={ui.toggleText}>
                    {title}
                    <small>{sub}</small>
                  </span>
                  <input
                    type='radio'
                    name='deposit'
                    checked={deposit === key}
                    onChange={() => setDeposit(key)}
                  />
                  <span className={ui.switch} aria-hidden='true' />
                </label>
              ))}
            </div>
            <div className={ui.formFoot}>
              <button
                type='button'
                className={ui.btn}
                disabled={!ready}
                onClick={save}
              >
                Add booking
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
