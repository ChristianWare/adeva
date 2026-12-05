"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useLenis } from "lenis/react";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import BookCalendar from "@/components/BookPage/BookCalendar/BookCalendar";
import {
  DIAGNOSES,
  OTHER_CONDITIONS,
  POLICY,
  SESSIONS,
  STOP_CONDITIONS,
  ZOOM_PAID_IN_FULL,
  sessionById,
  type SessionId,
} from "@/lib/bookingConfig";
import { formatDay, formatTime, pad } from "@/lib/bookingTimes";
import { CONTACT } from "@/lib/contact";
import styles from "./BookWizard.module.css";

/** A preview of the booking tool: every step works, but nothing is saved,
 *  nobody is emailed and no card is charged. */

type Step = 1 | 2 | 3 | 4;

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: "Session" },
  { n: 2, label: "Date & time" },
  { n: 3, label: "Your details" },
  { n: 4, label: "Review & pay" },
];

const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const noop = () => () => {};

export default function BookWizard({
  initialSession,
}: {
  initialSession?: string;
}) {
  // The calendar depends on today's date, so it waits for the browser.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const topRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  const [step, setStep] = useState<Step>(1);
  const [done, setDone] = useState(false);
  const [tried, setTried] = useState(false);

  // Step 1
  const [sessionId, setSessionId] = useState<SessionId | null>(
    sessionById(initialSession)?.id ?? null,
  );
  const [location, setLocation] = useState<"studio" | "zoom">("studio");
  const [who, setWho] = useState<"me" | "child" | null>(null);
  const [firstVisit, setFirstVisit] = useState<boolean | null>(null);
  const [hadFirst, setHadFirst] = useState(false);

  // Step 2
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<number | null>(null);

  // Step 3
  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    childName: "",
    childDob: "",
    stayInRoom: false,
    dob: "",
    address: "",
    occupation: "",
    goal1: "",
    goal2: "",
    goal3: "",
    otherCondition: "",
    otherDiagnosis: "",
    emName: "",
    emPhone: "",
    waiver: false,
    photo: "" as "" | "yes" | "no",
    signature: "",
    notes: "",
  });
  const [conditions, setConditions] = useState<string[]>([]);
  const [diagnoses, setDiagnoses] = useState<string[]>([]);

  // Step 4
  const [card, setCard] = useState({ number: "", exp: "", cvc: "", zip: "" });
  const [agree, setAgree] = useState(false);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));
  const toggle = (list: string[], v: string) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  const session = sessionById(sessionId);
  const isZoom = Boolean(session?.zoom && location === "zoom");
  const forChild = session?.childOnly ? true : who === "child";
  const isFirst = session?.returningOnly ? false : firstVisit;
  const dueToday = session
    ? isZoom && ZOOM_PAID_IN_FULL
      ? session.price
      : session.deposit
    : 0;
  const atVisit = session ? session.price - dueToday : 0;
  const stopped = Boolean(
    session?.biomagnetic &&
    isFirst &&
    conditions.some((c) => STOP_CONDITIONS.includes(c)),
  );

  const ok1 = Boolean(
    session &&
    (session.childOnly || who) &&
    (session.returningOnly ? hadFirst : firstVisit !== null),
  );
  const ok2 = Boolean(day && time !== null);
  const okContact =
    f.name.trim().length > 1 &&
    /\S+@\S+\.\S+/.test(f.email) &&
    f.phone.replace(/\D/g, "").length >= 10;
  const okChild =
    !forChild || (f.childName.trim() && f.childDob && f.stayInRoom);
  const okIntake =
    !isFirst ||
    Boolean(
      f.dob &&
      f.goal1.trim() &&
      f.emName.trim() &&
      f.emPhone.replace(/\D/g, "").length >= 10 &&
      f.waiver &&
      f.photo &&
      f.signature.trim().length > 1,
    );
  const ok3 = Boolean(okContact && okChild && okIntake && !stopped);
  const ok4 =
    card.number.replace(/\D/g, "").length >= 15 &&
    card.exp.replace(/\D/g, "").length === 4 &&
    card.cvc.replace(/\D/g, "").length >= 3 &&
    card.zip.replace(/\D/g, "").length === 5 &&
    agree;
  const okFor: Record<Step, boolean> = { 1: ok1, 2: ok2, 3: ok3, 4: ok4 };

  // Back to the top of the tool, through the smooth scroller when it's on.
  const toTop = () => {
    const el = topRef.current;
    if (!el) return;
    if (lenis) lenis.scrollTo(el);
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const go = (s: Step) => {
    setStep(s);
    setTried(false);
    toTop();
  };
  const next = () => {
    if (!okFor[step]) {
      setTried(true);
      return;
    }
    if (step === 4) {
      setDone(true);
      toTop();
      return;
    }
    go((step + 1) as Step);
  };

  const pickSession = (id: SessionId) => {
    setSessionId(id);
    // A different length changes the open times.
    setTime(null);
    if (id !== "fascia") setLocation("studio");
  };

  const when =
    day && time !== null
      ? `${formatDay(day, true)} · ${formatTime(time)}`
      : null;

  const checklist = [
    { label: "Session", ok: ok1 },
    { label: "Date & time", ok: ok2 },
    { label: isFirst ? "Details & intake form" : "Your details", ok: ok3 },
    { label: "Deposit", ok: done },
  ];

  const groups = useMemo(
    () =>
      SESSIONS.reduce<Record<string, typeof SESSIONS>>((acc, s) => {
        (acc[s.group] ??= []).push(s);
        return acc;
      }, {}),
    [],
  );

  const downloadIcs = () => {
    if (!session || !day || time === null) return;
    const start = `${day.replace(/-/g, "")}T${pad(Math.floor(time / 60))}${pad(time % 60)}00`;
    const endMin = time + session.length;
    const end = `${day.replace(/-/g, "")}T${pad(Math.floor(endMin / 60))}${pad(endMin % 60)}00`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Adeva4Wellness//Booking preview//EN",
      "BEGIN:VEVENT",
      `DTSTART;TZID=America/Phoenix:${start}`,
      `DTEND;TZID=America/Phoenix:${end}`,
      `SUMMARY:${session.group}: ${session.name} with Dionna`,
      `LOCATION:${isZoom ? "Zoom (link in your confirmation)" : "Central Phoenix studio (address in your confirmation)"}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "adeva4wellness-session.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  /* ---------- Summary (sidebar) ---------- */
  const summary = (
    <aside className={styles.side} aria-label='Your booking'>
      <div className={styles.sticky}>
        <ol className={styles.checklist}>
          {checklist.map((c) => (
            <li key={c.label} className={c.ok ? styles.checkOn : ""}>
              <span className={styles.checkDot} aria-hidden='true' />
              {c.label}
              <span className={styles.srOnly}>
                {c.ok ? " (done)" : " (to do)"}
              </span>
            </li>
          ))}
        </ol>

        <div className={styles.summary}>
          <p className={styles.summaryTitle}>Your booking</p>
          <dl className={styles.rows}>
            <div className={styles.row}>
              <dt>Session</dt>
              <dd>{session ? `${session.group} · ${session.name}` : "—"}</dd>
            </div>
            <div className={styles.row}>
              <dt>For</dt>
              <dd>
                {session
                  ? forChild
                    ? f.childName || "Your child"
                    : who === "me" || session.returningOnly
                      ? "You"
                      : "—"
                  : "—"}
              </dd>
            </div>
            <div className={styles.row}>
              <dt>Where</dt>
              <dd>
                {session ? (isZoom ? "Zoom" : "Central Phoenix studio") : "—"}
              </dd>
            </div>
            <div className={styles.row}>
              <dt>When</dt>
              <dd>{when ?? "—"}</dd>
            </div>
            <div className={styles.row}>
              <dt>Length</dt>
              <dd>{session?.lengthLabel ?? "—"}</dd>
            </div>
          </dl>

          <dl className={styles.totals}>
            <div className={styles.row}>
              <dt>Session price</dt>
              <dd>{session ? money(session.price) : "—"}</dd>
            </div>
            <div className={`${styles.row} ${styles.today}`}>
              <dt>
                {isZoom && ZOOM_PAID_IN_FULL
                  ? "Paid in full today"
                  : "Deposit today"}
              </dt>
              <dd>{session ? money(dueToday) : "—"}</dd>
            </div>
            <div className={styles.row}>
              <dt>At your visit</dt>
              <dd>{session ? money(atVisit) : "—"}</dd>
            </div>
          </dl>
          {(!session || atVisit > 0) && (
            <p className={styles.summaryNote}>
              Balance by card, cash, Zelle or HSA/FSA card.
            </p>
          )}
        </div>

        <a href={CONTACT.sms} className={styles.help}>
          Questions? Text Dionna at {CONTACT.phoneDisplay}
        </a>
      </div>
    </aside>
  );

  /* ---------- Confirmation ---------- */
  if (done && session) {
    return (
      <section className={styles.section}>
        <div ref={topRef} className={styles.anchor} />
        <div className={styles.inner}>
          <div className={styles.doneCard}>
            <span className={styles.doneIcon} aria-hidden='true' />
            <p className={styles.preview}>Preview · nothing was booked</p>
            <h2 className={`h3 ${styles.doneTitle}`}>
              You&apos;re booked, {f.name.trim().split(" ")[0]}.
            </h2>
            <p className={styles.doneLead}>
              {session.group} · {session.name}
              <br />
              {when}
            </p>

            <ol className={styles.nextList}>
              <li>
                <strong>Check your email.</strong>{" "}
                {isZoom
                  ? "Your confirmation has your Zoom link."
                  : "Your confirmation has the full studio address and parking directions."}
              </li>
              <li>
                <strong>Reminders</strong> come 3 days, 1 day and 1 hour before
                your visit.
              </li>
              <li>
                <strong>Need to change it?</strong> Use the link in your email
                to reschedule up to 24 hours ahead, or to cancel.
              </li>
              {atVisit > 0 && (
                <li>
                  <strong>At your visit</strong> you pay the rest,{" "}
                  {money(atVisit)}, by card, cash, Zelle or HSA/FSA card.
                </li>
              )}
            </ol>

            <div className={styles.doneActions}>
              <button
                type='button'
                className={styles.primaryBtn}
                onClick={downloadIcs}
              >
                Add to calendar
                <span className={styles.btnCircle} aria-hidden='true'>
                  <Arrow className={styles.btnArrow} />
                </span>
              </button>
              <Link href='/how-it-works' className={styles.linkBtn}>
                How it works
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  /* ---------- Wizard ---------- */
  return (
    <section className={styles.section}>
      <div ref={topRef} className={styles.anchor} />
      <div className={styles.inner}>
        <div className={styles.main}>
          <ol className={styles.stepper}>
            {STEPS.map((s) => {
              const state = s.n === step ? "on" : s.n < step ? "done" : "todo";
              return (
                <li key={s.n} className={styles[`step_${state}`]}>
                  <button
                    type='button'
                    className={styles.stepBtn}
                    disabled={s.n >= step}
                    onClick={() => go(s.n)}
                    aria-current={s.n === step ? "step" : undefined}
                  >
                    <span className={styles.stepNum}>{s.n}</span>
                    <span className={styles.stepLabel}>{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className={styles.pane}>
            {/* ----- Step 1: session ----- */}
            {step === 1 && (
              <>
                <h2 className={styles.paneTitle}>1. Choose your session</h2>
                <p className={styles.paneLead}>
                  Not sure? Most people start with a first Biomagnetic session.
                </p>

                {Object.entries(groups).map(([group, list]) => (
                  <fieldset key={group} className={styles.group}>
                    <legend className={styles.groupTitle}>{group}</legend>
                    <div className={styles.options}>
                      {list.map((s) => (
                        <label
                          key={s.id}
                          className={`${styles.option} ${sessionId === s.id ? styles.optionOn : ""}`}
                        >
                          <input
                            type='radio'
                            name='session'
                            className={styles.radio}
                            checked={sessionId === s.id}
                            onChange={() => pickSession(s.id)}
                          />
                          <span className={styles.optionTop}>
                            <span className={styles.optionName}>{s.name}</span>
                            <span className={styles.optionPrice}>
                              {money(s.price)}
                            </span>
                          </span>
                          <span className={styles.optionMeta}>
                            {s.lengthLabel} · {money(s.deposit)} deposit
                          </span>
                          {s.note && (
                            <span className={styles.optionNote}>{s.note}</span>
                          )}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}

                {session?.zoom && (
                  <fieldset className={styles.group}>
                    <legend className={styles.groupTitle}>Where?</legend>
                    <div className={styles.chips}>
                      {(["studio", "zoom"] as const).map((l) => (
                        <label
                          key={l}
                          className={`${styles.chip} ${location === l ? styles.chipOn : ""}`}
                        >
                          <input
                            type='radio'
                            name='location'
                            className={styles.radio}
                            checked={location === l}
                            onChange={() => setLocation(l)}
                          />
                          {l === "studio" ? "In the studio" : "On Zoom"}
                        </label>
                      ))}
                    </div>
                    {isZoom && ZOOM_PAID_IN_FULL && (
                      <p className={styles.hint}>
                        Zoom sessions are paid in full when you book.
                        You&apos;ll need a quiet space with room to move.
                      </p>
                    )}
                  </fieldset>
                )}

                {session && !session.childOnly && (
                  <fieldset className={styles.group}>
                    <legend className={styles.groupTitle}>
                      Who is this session for?
                    </legend>
                    <div className={styles.chips}>
                      {(["me", "child"] as const).map((w) => (
                        <label
                          key={w}
                          className={`${styles.chip} ${who === w ? styles.chipOn : ""}`}
                        >
                          <input
                            type='radio'
                            name='who'
                            className={styles.radio}
                            checked={who === w}
                            onChange={() => setWho(w)}
                          />
                          {w === "me" ? "Me" : "My child"}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                {session &&
                  (session.returningOnly ? (
                    <label className={styles.check}>
                      <input
                        type='checkbox'
                        checked={hadFirst}
                        onChange={(e) => setHadFirst(e.target.checked)}
                      />
                      <span>
                        I&apos;ve had a first Biomagnetic session with Dionna.
                      </span>
                    </label>
                  ) : (
                    <fieldset className={styles.group}>
                      <legend className={styles.groupTitle}>
                        Is this {forChild ? "your child's" : "your"} first visit
                        with Dionna?
                      </legend>
                      <div className={styles.chips}>
                        {[true, false].map((v) => (
                          <label
                            key={String(v)}
                            className={`${styles.chip} ${firstVisit === v ? styles.chipOn : ""}`}
                          >
                            <input
                              type='radio'
                              name='first'
                              className={styles.radio}
                              checked={firstVisit === v}
                              onChange={() => setFirstVisit(v)}
                            />
                            {v ? "Yes, first visit" : "No, I've been before"}
                          </label>
                        ))}
                      </div>
                      {firstVisit && (
                        <p className={styles.hint}>
                          You&apos;ll fill out a short intake and consent form
                          in step 3.
                        </p>
                      )}
                    </fieldset>
                  ))}
              </>
            )}

            {/* ----- Step 2: date and time ----- */}
            {step === 2 && session && (
              <>
                <h2 className={styles.paneTitle}>2. Pick a date and time</h2>
                <p className={styles.paneLead}>
                  Wednesday to Friday, 11am to 5pm, Arizona time. Booked at
                  least 24 hours ahead.
                </p>
                {mounted ? (
                  <BookCalendar
                    length={session.length}
                    day={day}
                    time={time}
                    onDay={(d) => {
                      setDay(d);
                      setTime(null);
                    }}
                    onTime={setTime}
                  />
                ) : (
                  <div className={styles.loading} />
                )}
              </>
            )}

            {/* ----- Step 3: details and intake ----- */}
            {step === 3 && session && (
              <>
                <h2 className={styles.paneTitle}>3. Your details</h2>
                <p className={styles.paneLead}>
                  {isFirst
                    ? "Your contact details, then a short intake and consent form. You only fill this out once."
                    : "So Dionna can confirm your visit and send reminders."}
                </p>

                <div className={styles.block}>
                  <p className={styles.blockTitle}>
                    {forChild ? "Parent or guardian" : "Contact"}
                  </p>
                  <div className={styles.fields}>
                    <Field
                      label='Full name'
                      value={f.name}
                      onChange={(v) => set("name", v)}
                      autoComplete='name'
                      wide
                    />
                    <Field
                      label='Email'
                      type='email'
                      value={f.email}
                      onChange={(v) => set("email", v)}
                      autoComplete='email'
                    />
                    <Field
                      label='Mobile phone'
                      type='tel'
                      value={f.phone}
                      onChange={(v) => set("phone", v)}
                      autoComplete='tel'
                    />
                  </div>
                </div>

                {forChild && (
                  <div className={styles.block}>
                    <p className={styles.blockTitle}>Your child</p>
                    <div className={styles.fields}>
                      <Field
                        label="Child's name"
                        value={f.childName}
                        onChange={(v) => set("childName", v)}
                      />
                      <Field
                        label='Date of birth'
                        type='date'
                        value={f.childDob}
                        onChange={(v) => set("childDob", v)}
                      />
                    </div>
                    <label className={styles.check}>
                      <input
                        type='checkbox'
                        checked={f.stayInRoom}
                        onChange={(e) => set("stayInRoom", e.target.checked)}
                      />
                      <span>
                        I&apos;m the parent or guardian, and I&apos;ll stay in
                        the room for the whole session.
                      </span>
                    </label>
                  </div>
                )}

                {isFirst && (
                  <>
                    <div className={styles.block}>
                      <p className={styles.blockTitle}>
                        About {forChild ? "your child" : "you"}
                      </p>
                      <div className={styles.fields}>
                        {!forChild && (
                          <Field
                            label='Date of birth'
                            type='date'
                            value={f.dob}
                            onChange={(v) => set("dob", v)}
                          />
                        )}
                        {forChild && (
                          <Field
                            label='Your date of birth'
                            type='date'
                            value={f.dob}
                            onChange={(v) => set("dob", v)}
                          />
                        )}
                        <Field
                          label='Occupation (optional)'
                          value={f.occupation}
                          onChange={(v) => set("occupation", v)}
                          optional
                        />
                        <Field
                          label='Home address (optional)'
                          value={f.address}
                          onChange={(v) => set("address", v)}
                          autoComplete='street-address'
                          optional
                          wide
                        />
                      </div>
                    </div>

                    <div className={styles.block}>
                      <p className={styles.blockTitle}>
                        What would you like to achieve?
                      </p>
                      <div className={styles.fields}>
                        <Field
                          label='Goal 1'
                          value={f.goal1}
                          onChange={(v) => set("goal1", v)}
                          wide
                        />
                        <Field
                          label='Goal 2 (optional)'
                          value={f.goal2}
                          onChange={(v) => set("goal2", v)}
                          optional
                          wide
                        />
                        <Field
                          label='Goal 3 (optional)'
                          value={f.goal3}
                          onChange={(v) => set("goal3", v)}
                          optional
                          wide
                        />
                      </div>
                    </div>

                    <fieldset className={styles.block}>
                      <legend className={styles.blockTitle}>
                        Check any that apply{forChild ? " to your child" : ""}
                      </legend>
                      <div className={styles.checkGrid}>
                        {[...STOP_CONDITIONS, ...OTHER_CONDITIONS].map((c) => (
                          <label key={c} className={styles.check}>
                            <input
                              type='checkbox'
                              checked={conditions.includes(c)}
                              onChange={() =>
                                setConditions((l) => toggle(l, c))
                              }
                            />
                            <span>{c}</span>
                          </label>
                        ))}
                      </div>
                      <Field
                        label='Other (optional)'
                        value={f.otherCondition}
                        onChange={(v) => set("otherCondition", v)}
                        optional
                        wide
                      />

                      {stopped && (
                        <div className={styles.stop} role='alert'>
                          <p className={styles.stopTitle}>
                            Please text Dionna before booking
                          </p>
                          <p>
                            Biomagnetic sessions aren&apos;t suitable with an
                            implanted electronic medical device or during
                            pregnancy. Dionna can talk through what might suit
                            you instead.
                          </p>
                          <a href={CONTACT.sms} className={styles.stopLink}>
                            Text {CONTACT.phoneDisplay} →
                          </a>
                        </div>
                      )}
                    </fieldset>

                    <fieldset className={styles.block}>
                      <legend className={styles.blockTitle}>
                        Any other clinical diagnosis?
                      </legend>
                      <div className={styles.checkGrid}>
                        {DIAGNOSES.map((c) => (
                          <label key={c} className={styles.check}>
                            <input
                              type='checkbox'
                              checked={diagnoses.includes(c)}
                              onChange={() => setDiagnoses((l) => toggle(l, c))}
                            />
                            <span>{c}</span>
                          </label>
                        ))}
                      </div>
                      <Field
                        label='Other (optional)'
                        value={f.otherDiagnosis}
                        onChange={(v) => set("otherDiagnosis", v)}
                        optional
                        wide
                      />
                    </fieldset>

                    <div className={styles.block}>
                      <p className={styles.blockTitle}>Emergency contact</p>
                      <div className={styles.fields}>
                        <Field
                          label='Name'
                          value={f.emName}
                          onChange={(v) => set("emName", v)}
                        />
                        <Field
                          label='Phone'
                          type='tel'
                          value={f.emPhone}
                          onChange={(v) => set("emPhone", v)}
                        />
                      </div>
                    </div>

                    <div className={styles.block}>
                      <p className={styles.blockTitle}>Consent</p>
                      <div className={styles.waiver}>
                        <p>
                          Biomagnetic Adjustment Therapy, fascia maneuvers,
                          emotional release work and herbal support are wellness
                          practices, not medical care. Dionna does not diagnose
                          any disease or condition, and sessions don&apos;t
                          replace your doctor. Results are based on each
                          individual and are not guaranteed.
                        </p>
                        <p>
                          By signing, you confirm the health information above
                          is true, you understand the risks described in the
                          Informed Consent, Assumption of Risk and Liability
                          Waiver, and you release Adeva4Wellness LLC as set out
                          in that waiver.
                        </p>
                      </div>
                      <label className={styles.check}>
                        <input
                          type='checkbox'
                          checked={f.waiver}
                          onChange={(e) => set("waiver", e.target.checked)}
                        />
                        <span>
                          I&apos;ve read and agree to the consent and waiver.
                        </span>
                      </label>

                      <p className={styles.subLabel}>
                        May Dionna share photos or words from your sessions
                        (first name or initials only)?
                      </p>
                      <div className={styles.chips}>
                        {(["yes", "no"] as const).map((v) => (
                          <label
                            key={v}
                            className={`${styles.chip} ${f.photo === v ? styles.chipOn : ""}`}
                          >
                            <input
                              type='radio'
                              name='photo'
                              className={styles.radio}
                              checked={f.photo === v}
                              onChange={() => set("photo", v)}
                            />
                            {v === "yes" ? "Yes" : "No"}
                          </label>
                        ))}
                      </div>

                      <Field
                        label={
                          forChild
                            ? "Type your full name to sign as parent or guardian"
                            : "Type your full name to sign"
                        }
                        value={f.signature}
                        onChange={(v) => set("signature", v)}
                        signature
                        wide
                      />
                    </div>
                  </>
                )}

                <div className={styles.block}>
                  <Field
                    label='Anything Dionna should know? (optional)'
                    value={f.notes}
                    onChange={(v) => set("notes", v)}
                    textarea
                    optional
                    wide
                  />
                </div>
              </>
            )}

            {/* ----- Step 4: review and pay ----- */}
            {step === 4 && session && (
              <>
                <h2 className={styles.paneTitle}>4. Review &amp; pay</h2>
                <p className={styles.paneLead}>
                  {isZoom && ZOOM_PAID_IN_FULL
                    ? `Pay ${money(dueToday)} today to book your Zoom session.`
                    : `A ${money(dueToday)} deposit holds your spot and goes toward your session. You pay the rest at your visit.`}
                </p>

                <div className={styles.review}>
                  <div className={styles.reviewRow}>
                    <span>Session</span>
                    <span>
                      {session.group} · {session.name}
                    </span>
                    <button
                      type='button'
                      className={styles.edit}
                      onClick={() => go(1)}
                    >
                      Edit
                    </button>
                  </div>
                  <div className={styles.reviewRow}>
                    <span>When</span>
                    <span>{when}</span>
                    <button
                      type='button'
                      className={styles.edit}
                      onClick={() => go(2)}
                    >
                      Edit
                    </button>
                  </div>
                  <div className={styles.reviewRow}>
                    <span>Name</span>
                    <span>
                      {f.name}
                      {forChild && f.childName ? ` for ${f.childName}` : ""}
                    </span>
                    <button
                      type='button'
                      className={styles.edit}
                      onClick={() => go(3)}
                    >
                      Edit
                    </button>
                  </div>
                </div>

                <div className={styles.block}>
                  <p className={styles.blockTitle}>Payment</p>
                  <p className={styles.preview}>Preview · no card is charged</p>
                  <div className={styles.wallets}>
                    <span className={styles.wallet}>Apple Pay</span>
                    <span className={styles.wallet}>Google Pay</span>
                  </div>
                  <p className={styles.or}>or pay with card</p>
                  <div className={styles.cardBox}>
                    <Field
                      label='Card number'
                      value={card.number}
                      onChange={(v) =>
                        setCard((c) => ({
                          ...c,
                          number: v
                            .replace(/\D/g, "")
                            .slice(0, 16)
                            .replace(/(\d{4})(?=\d)/g, "$1 "),
                        }))
                      }
                      inputMode='numeric'
                      autoComplete='cc-number'
                      placeholder='1234 5678 9012 3456'
                      wide
                    />
                    <Field
                      label='Expiry'
                      value={card.exp}
                      onChange={(v) => {
                        const d = v.replace(/\D/g, "").slice(0, 4);
                        setCard((c) => ({
                          ...c,
                          exp:
                            d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d,
                        }));
                      }}
                      inputMode='numeric'
                      autoComplete='cc-exp'
                      placeholder='MM/YY'
                    />
                    <Field
                      label='CVC'
                      value={card.cvc}
                      onChange={(v) =>
                        setCard((c) => ({
                          ...c,
                          cvc: v.replace(/\D/g, "").slice(0, 4),
                        }))
                      }
                      inputMode='numeric'
                      autoComplete='cc-csc'
                      placeholder='123'
                    />
                    <Field
                      label='ZIP'
                      value={card.zip}
                      onChange={(v) =>
                        setCard((c) => ({
                          ...c,
                          zip: v.replace(/\D/g, "").slice(0, 5),
                        }))
                      }
                      inputMode='numeric'
                      autoComplete='postal-code'
                      placeholder='85012'
                    />
                  </div>
                  <p className={styles.secure}>
                    Payments go through Square. HSA and FSA cards work like any
                    card.
                  </p>
                </div>

                <div className={styles.block}>
                  <p className={styles.policy}>{POLICY}</p>
                  <label className={styles.check}>
                    <input
                      type='checkbox'
                      checked={agree}
                      onChange={(e) => setAgree(e.target.checked)}
                    />
                    <span>
                      I understand the deposit and cancellation policy.{" "}
                      <Link
                        href='/policies#rescheduling'
                        className={styles.policyLink}
                        target='_blank'
                      >
                        Read the full policies
                      </Link>
                    </span>
                  </label>
                </div>
              </>
            )}

            <div className={styles.nav}>
              {step > 1 && (
                <button
                  type='button'
                  className={styles.backBtn}
                  onClick={() => go((step - 1) as Step)}
                >
                  Back
                </button>
              )}
              <button
                type='button'
                className={styles.primaryBtn}
                onClick={next}
                disabled={step === 3 && stopped}
              >
                {step === 4 ? `Pay ${money(dueToday)} and book` : "Continue"}
                <span className={styles.btnCircle} aria-hidden='true'>
                  <Arrow className={styles.btnArrow} />
                </span>
              </button>
            </div>
            {tried && !okFor[step] && (
              <p className={styles.error} role='alert'>
                {step === 1 &&
                  "Please choose a session and answer the questions above."}
                {step === 2 && "Please pick a day and a time."}
                {step === 3 &&
                  "Please fill in the fields that aren't marked optional, and agree to the consent."}
                {step === 4 &&
                  "Please fill in your card details and agree to the policy."}
              </p>
            )}
          </div>
        </div>

        {summary}
      </div>
    </section>
  );
}

/* ---------- A labelled input ---------- */
function Field({
  label,
  value,
  onChange,
  type = "text",
  wide,
  optional,
  textarea,
  signature,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  wide?: boolean;
  optional?: boolean;
  textarea?: boolean;
  signature?: boolean;
  autoComplete?: string;
  inputMode?: "numeric" | "text";
  placeholder?: string;
}) {
  return (
    <label className={`${styles.field} ${wide ? styles.wide : ""}`}>
      <span className={styles.label}>{label}</span>
      {textarea ? (
        <textarea
          className={`${styles.input} ${styles.textarea}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
        />
      ) : (
        <input
          className={`${styles.input} ${signature ? styles.signature : ""}`}
          type={type}
          value={value}
          required={!optional}
          onChange={(e) => onChange(e.target.value)}
          {...rest}
        />
      )}
    </label>
  );
}
