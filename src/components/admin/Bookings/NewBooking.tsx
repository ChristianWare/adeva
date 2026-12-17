"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  PAY_METHODS,
  addDays,
  freeTimes,
  isOff,
  money,
  type PayMethod,
} from "@/lib/admin/data";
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
import DateField from "../DateField/DateField";
import LeaveGuard, {
  releaseLeaveGuard,
} from "@/components/shared/LeaveGuard/LeaveGuard";

type Deposit = "paid" | "skip";

/** Phone numbers as they're typed: (602) 555-5555. */
function formatPhone(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("1")) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length === 0) return "";
  if (d.length <= 3) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** For bookings that come in by text, phone or in person. Saved for real:
 *  the time is taken on the website too, and the client can be emailed
 *  their confirmation. Only saved clients can be picked (the sample ones
 *  are for show). */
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
  const [deposit, setDeposit] = useState<Deposit>("skip");
  const [method, setMethod] = useState<PayMethod | "">("");
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Clients saved in the database, newest booking first in the list.
  const saved = clients
    .filter((c) => c.online)
    .sort((a, z) => a.name.localeCompare(z.name));
  const picked = saved.find((c) => c.id === who);
  const emailTo = who === "new" ? email.trim() : (picked?.email ?? "");
  const canEmail = looksLikeEmail(emailTo);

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

  // Anything filled in yet? Then leaving the page asks first.
  const started =
    who !== "new" ||
    Boolean(name.trim() || email.trim() || phone || day || time) ||
    Boolean(note.trim()) ||
    hadFirst ||
    sessionId !== "bio-first" ||
    location !== "studio" ||
    deposit !== "skip" ||
    !notify;

  const ready =
    Boolean(day && time) &&
    (deposit !== "paid" || Boolean(method)) &&
    (who !== "new" ||
      (name.trim().length > 1 &&
        phone.replace(/\D/g, "").length === 10 &&
        (!email.trim() || looksLikeEmail(email.trim()))));

  const save = async () => {
    if (!ready || saving) return;
    setSaving(true);
    setError("");
    const result = await admin.createBooking({
      clientId: who === "new" ? null : who,
      newClient:
        who === "new"
          ? { name: name.trim(), email: email.trim(), phone, hadFirst }
          : null,
      sessionId,
      location: zoom ? "zoom" : "studio",
      day,
      time: Number(time),
      deposit: deposit === "paid" ? "paid" : "none",
      payMethod: deposit === "paid" && method ? method : null,
      note: note.trim(),
      notify: notify && canEmail,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    admin.toast(
      result.emailed ? "Booking added · confirmation emailed" : "Booking added",
    );
    await releaseLeaveGuard();
    router.push(`/admin/bookings/${result.id}`);
  };

  return (
    <div>
      <LeaveGuard when={started} look='admin' fallback='/admin/bookings' />
      <PageHead
        title='Add a booking'
        sub='For bookings that come in by text, phone or in person.'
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
                  {saved.map((c) => (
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
                      inputMode='tel'
                      placeholder='(602) 555-5555'
                      value={phone}
                      onChange={(e) => setPhone(formatPhone(e.target.value))}
                      autoComplete='off'
                    />
                  </Field>
                  <Field
                    label='Email (optional)'
                    hint='Their booking confirmation goes here.'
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
              <DateField
                label='Date'
                hint={dayHint}
                min={addDays(today, 0)}
                value={day}
                onChange={(d) => {
                  setDay(d);
                  setTime("");
                }}
              />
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
                    "skip",
                    "No deposit this time",
                    "The full price is due at the visit.",
                  ],
                  [
                    "paid",
                    "Already paid",
                    "You took it by card, cash, Zelle or HSA/FSA.",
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
              {deposit === "paid" && (
                <Field label='Paid by'>
                  <select
                    className={ui.input}
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PayMethod)}
                  >
                    <option value=''>Choose how</option>
                    {PAY_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <label
                className={`${ui.toggle} ${ui.toggleOff}`}
                aria-disabled='true'
              >
                <span className={ui.toggleText}>
                  Send a payment link
                  <small>Coming soon: a Square link they pay by email.</small>
                </span>
                <input type='radio' name='deposit' disabled />
                <span className={ui.switch} aria-hidden='true' />
              </label>
            </div>

            <label className={ui.toggle} style={{ marginTop: "1.6rem" }}>
              <span className={ui.toggleText}>
                Email the client a confirmation
                <small>
                  {canEmail
                    ? `To ${emailTo}: the date, time, place and what's due.`
                    : "Add an email for the client to send one."}
                </small>
              </span>
              <input
                type='checkbox'
                checked={notify && canEmail}
                disabled={!canEmail}
                onChange={(e) => setNotify(e.target.checked)}
              />
              <span className={ui.switch} aria-hidden='true' />
            </label>

            {error && (
              <p className={ui.formError} role='alert'>
                {error}
              </p>
            )}
            <div className={ui.formFoot}>
              <button
                type='button'
                className={ui.btn}
                disabled={!ready || saving}
                onClick={save}
              >
                {saving ? "Adding…" : "Add booking"}
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
