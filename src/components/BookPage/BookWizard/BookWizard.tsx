"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useLenis } from "lenis/react";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import BookCalendar from "@/components/BookPage/BookCalendar/BookCalendar";
import {
  DIAGNOSES,
  FULL_PAYMENT_POLICY,
  OTHER_CONDITIONS,
  POLICY,
  SESSIONS,
  STOP_CONDITIONS,
  ZOOM_PAID_IN_FULL,
  sessionById,
  type SessionId,
} from "@/lib/bookingConfig";
import AddressField from "@/components/admin/AddressField/AddressField";
import LeaveGuard from "@/components/shared/LeaveGuard/LeaveGuard";
import {
  RELATIONS,
  dueToday as amountDue,
  sameName,
  type BookingRequest,
} from "@/lib/bookingRequest";
import { celebrate } from "@/lib/celebrate";
import { CONSENT, CONSENT_AGREE, PHOTO_QUESTION } from "@/lib/consent";
import { formatDay, formatTime, pad, type Busy } from "@/lib/bookingTimes";
import { CONTACT } from "@/lib/contact";
import SquareCard, { type CardHandle } from "./SquareCard";
import styles from "./BookWizard.module.css";

/** The booking tool. The last step charges the deposit (or a Zoom
 *  session in full) through Square, then the booking is saved and the
 *  confirmation emails go out. */

type Booked = {
  id: string;
  paid: number;
  receiptUrl: string | null;
  testMode: boolean;
  emailed: boolean;
};

type Step = 1 | 2 | 3 | 4;

const STEPS: { n: Step; label: string }[] = [
  { n: 1, label: "Session" },
  { n: 2, label: "Date & time" },
  { n: 3, label: "Your details" },
  { n: 4, label: "Review & pay" },
];

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

/** Times already booked. Null if they couldn't be loaded: the server
 *  checks again when paying. */
async function fetchBusy(): Promise<Busy[] | null> {
  try {
    const res = await fetch("/api/book/busy", { cache: "no-store" });
    if (!res.ok) return null;
    return ((await res.json()) as { busy: Busy[] }).busy;
  } catch {
    return null;
  }
}
const noop = () => () => {};

/** Phone numbers as they're typed: (602) 555-5555. A leading 1 (US
 *  country code) is dropped, and anything past 10 digits is ignored. */
function formatPhone(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("1")) d = d.slice(1);
  d = d.slice(0, 10);
  if (d.length === 0) return "";
  if (d.length <= 3) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}

/** How each step slides in: from the right going forward, from the left
 *  going back. */
const SLIDE_MS = 450;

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
  // Which way the next step slides in (1 forward, -1 back).
  const [dir, setDir] = useState<1 | -1>(1);
  const stageRef = useRef<HTMLDivElement>(null);
  const lastHeight = useRef(0);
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
    emRelation: "",
    emPhone: "",
    waiver: false,
    photo: "" as "" | "yes" | "no",
    signature: "",
    notes: "",
  });
  const [conditions, setConditions] = useState<string[]>([]);
  const [diagnoses, setDiagnoses] = useState<string[]>([]);

  // Step 4
  const [agree, setAgree] = useState(false);
  // Studio sessions: pay the deposit now (the rest at the visit), or all
  // of it now. Zoom sessions are always paid in full.
  const [payInFull, setPayInFull] = useState(false);
  const cardHandle = useRef<CardHandle | null>(null);
  const [cardReady, setCardReady] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<{
    text: string;
    taken?: boolean;
  } | null>(null);
  const [booked, setBooked] = useState<Booked | null>(null);

  // Anything picked or typed yet? Then leaving the page asks first.
  const started =
    step > 1 ||
    sessionId !== (sessionById(initialSession)?.id ?? null) ||
    location !== "studio" ||
    who !== null ||
    firstVisit !== null ||
    hadFirst ||
    day !== null ||
    Object.values(f).some(Boolean) ||
    conditions.length > 0 ||
    diagnoses.length > 0 ||
    agree;

  // Times already booked, so the calendar shows them as taken.
  const [busy, setBusy] = useState<Busy[]>([]);
  const reloadBusy = () =>
    fetchBusy().then((list) => {
      if (list) setBusy(list);
    });
  useEffect(() => {
    let live = true;
    fetchBusy().then((list) => {
      if (live && list) setBusy(list);
    });
    return () => {
      live = false;
    };
  }, []);
  const onCardReady = useCallback((handle: CardHandle | null) => {
    cardHandle.current = handle;
    setCardReady(Boolean(handle));
  }, []);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) =>
    setF((prev) => ({ ...prev, [k]: v }));
  const toggle = (list: string[], v: string) =>
    list.includes(v) ? list.filter((x) => x !== v) : [...list, v];

  const session = sessionById(sessionId);
  const isZoom = Boolean(session?.zoom && location === "zoom");
  const forChild = session?.childOnly ? true : who === "child";
  const isFirst = session?.returningOnly ? false : firstVisit;
  const fullNow = (isZoom && ZOOM_PAID_IN_FULL) || (!isZoom && payInFull);
  const dueToday = session
    ? amountDue(session, isZoom ? "zoom" : "studio", fullNow)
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
      f.emRelation &&
      f.emPhone.replace(/\D/g, "").length >= 10 &&
      f.waiver &&
      f.photo &&
      sameName(f.signature, f.name),
    );
  const ok3 = Boolean(okContact && okChild && okIntake && !stopped);
  const ok4 = cardReady && agree;
  const okFor: Record<Step, boolean> = { 1: ok1, 2: ok2, 3: ok3, 4: ok4 };

  // After a Continue that couldn't go on, each part still needed gets a
  // pulsing red ring until it's filled in.
  const miss = (bad: boolean) => (tried && bad ? styles.missing : "");
  const digits = (v: string) => v.replace(/\D/g, "").length;
  const bad = {
    session: !session,
    who: Boolean(session && !session.childOnly && !who),
    first: Boolean(session && !session.returningOnly && firstVisit === null),
    hadFirst: Boolean(session?.returningOnly && !hadFirst),
    when: !ok2,
    name: f.name.trim().length <= 1,
    email: !/\S+@\S+\.\S+/.test(f.email),
    phone: digits(f.phone) < 10,
    childName: !f.childName.trim(),
    childDob: !f.childDob,
    stayInRoom: !f.stayInRoom,
    dob: !f.dob,
    goal1: !f.goal1.trim(),
    emName: !f.emName.trim(),
    emRelation: !f.emRelation,
    emPhone: digits(f.emPhone) < 10,
    waiver: !f.waiver,
    photo: !f.photo,
    signature: !sameName(f.signature, f.name),
    agree: !agree,
  };

  // Back to the top of the tool, through the smooth scroller when it's on.
  const toTop = () => {
    const el = topRef.current;
    if (!el) return;
    if (lenis) lenis.scrollTo(el);
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const go = (s: Step) => {
    setDir(s >= step ? 1 : -1);
    setStep(s);
    setTried(false);
    toTop();
  };
  // Keeps track of how tall the step is, so a change of step can grow or
  // shrink smoothly from the old height to the new one.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const watcher = new ResizeObserver(() => {
      if (!stage.style.height) lastHeight.current = stage.offsetHeight;
    });
    watcher.observe(stage);
    return () => watcher.disconnect();
  }, [done]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const from = lastHeight.current;
    if (!stage || !from) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const to = stage.scrollHeight;
    if (Math.abs(to - from) < 2) return;
    stage.style.height = `${from}px`;
    stage.style.overflow = "hidden";
    void stage.offsetHeight; // start from the old height
    stage.style.transition = `height ${SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    stage.style.height = `${to}px`;
    const settle = window.setTimeout(() => {
      stage.style.height = "";
      stage.style.overflow = "";
      stage.style.transition = "";
      lastHeight.current = stage.offsetHeight;
    }, SLIDE_MS + 30);
    return () => window.clearTimeout(settle);
  }, [step]);

  /** Gets a card token from Square, then books and pays in one call. */
  const pay = async () => {
    if (!session || !day || time === null || !cardHandle.current) return;
    setPaying(true);
    setPayError(null);
    const [givenName, ...rest] = f.name.trim().split(/\s+/);
    const tokenized = await cardHandle.current.tokenize({
      amount: dueToday.toFixed(2),
      currencyCode: "USD",
      intent: "CHARGE",
      customerInitiated: true,
      sellerKeyedIn: false,
      billingContact: {
        givenName,
        familyName: rest.join(" "),
        email: f.email.trim(),
        phone: f.phone.trim(),
      },
    });
    if ("error" in tokenized) {
      setPayError({ text: tokenized.error });
      setPaying(false);
      return;
    }

    const request: BookingRequest = {
      token: tokenized.token,
      payInFull: fullNow && !isZoom,
      sessionId: session.id,
      location: isZoom ? "zoom" : "studio",
      who: session.childOnly ? "child" : who,
      firstVisit: session.returningOnly ? false : firstVisit,
      hadFirst,
      day,
      time,
      contact: { name: f.name, email: f.email, phone: f.phone },
      child: forChild
        ? { name: f.childName, dob: f.childDob, stayInRoom: f.stayInRoom }
        : null,
      intake: isFirst
        ? {
            dob: f.dob,
            address: f.address,
            occupation: f.occupation,
            goals: [f.goal1, f.goal2, f.goal3],
            conditions,
            otherCondition: f.otherCondition,
            diagnoses,
            otherDiagnosis: f.otherDiagnosis,
            emName: f.emName,
            emRelation: f.emRelation,
            emPhone: f.emPhone,
            waiver: f.waiver,
            photo: f.photo,
            signature: f.signature,
          }
        : null,
      notes: f.notes,
      agree,
    };

    try {
      const res = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<Booked> & {
        error?: string;
        taken?: boolean;
      };
      if (!res.ok || !data.id) {
        setPayError({
          text: data.error ?? "Something went wrong. Please try again.",
          taken: data.taken,
        });
        if (data.taken) reloadBusy();
        setPaying(false);
        return;
      }
      setBooked(data as Booked);
      setDone(true);
      toTop();
      celebrate();
    } catch {
      setPayError({
        text: "We couldn't reach the site. Please check your connection and try again.",
      });
      setPaying(false);
    }
  };

  // Brings the first part still needed into view, once it's been ringed.
  const showFirstMissing = () =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = topRef.current?.parentElement?.querySelector<HTMLElement>(
          `.${styles.missing}, .${styles.inputMissing}`,
        );
        if (!el) return;
        const offset = -Math.max(
          120,
          (window.innerHeight - el.offsetHeight) / 2,
        );
        if (lenis) lenis.scrollTo(el, { offset });
        else el.scrollIntoView({ behavior: "smooth", block: "center" });
      }),
    );

  const next = () => {
    if (!okFor[step]) {
      setTried(true);
      showFirstMissing();
      return;
    }
    if (step === 4) {
      if (!paying) pay();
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
    {
      label: fullNow ? "Payment" : "Deposit",
      ok: done,
    },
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
      "PRODID:-//Adeva4Wellness//Booking//EN",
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
              <dt>{fullNow ? "Paid in full today" : "Deposit today"}</dt>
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
  if (done && session && booked) {
    return (
      <section className={styles.section}>
        <LeaveGuard when={false} />
        <div ref={topRef} className={styles.anchor} />
        <div className={styles.inner}>
          <div className={styles.doneCard}>
            <span className={styles.doneIcon} aria-hidden='true' />
            {booked.testMode && (
              <p className={styles.preview}>Test mode · paid with a test card</p>
            )}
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
                {booked.emailed ? (
                  <>
                    <strong>Check your email.</strong> Your confirmation went
                    to {f.email.trim()}
                    {isZoom
                      ? "."
                      : ", with the full studio address."}
                  </>
                ) : (
                  <>
                    <strong>Your booking is saved.</strong> Your confirmation
                    email didn&apos;t go out, so text Dionna at{" "}
                    {CONTACT.phoneDisplay} for the{" "}
                    {isZoom ? "Zoom link" : "studio address"}.
                  </>
                )}
              </li>
              <li>
                <strong>Paid today:</strong> {money(booked.paid)}.{" "}
                {booked.receiptUrl && (
                  <a
                    href={booked.receiptUrl}
                    className={styles.receipt}
                    target='_blank'
                    rel='noopener noreferrer'
                  >
                    See your receipt
                  </a>
                )}
              </li>
              <li>
                <strong>Need to change it?</strong> Text Dionna at{" "}
                {CONTACT.phoneDisplay} at least 24 hours ahead.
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
      <LeaveGuard when={started && !done} />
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
            <div ref={stageRef} className={styles.stage}>
              <div
                key={step}
                className={dir > 0 ? styles.fromRight : styles.fromLeft}
              >
                {/* ----- Step 1: session ----- */}
                {step === 1 && (
                  <>
                    <h2 className={styles.paneTitle}>1. Choose your session</h2>
                    <p className={styles.paneLead}>
                      Not sure? Most people start with a first Biomagnetic
                      session.
                    </p>

                    <div
                      className={`${styles.sessionPick} ${miss(bad.session)}`}
                    >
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
                                  <span className={styles.optionName}>
                                    {s.name}
                                  </span>
                                  <span className={styles.optionPrice}>
                                    {money(s.price)}
                                  </span>
                                </span>
                                <span className={styles.optionMeta}>
                                  {s.lengthLabel} · {money(s.deposit)} deposit
                                </span>
                                {s.note && (
                                  <span className={styles.optionNote}>
                                    {s.note}
                                  </span>
                                )}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      ))}
                    </div>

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
                      <fieldset className={`${styles.group} ${miss(bad.who)}`}>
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
                        <label
                          className={`${styles.check} ${miss(bad.hadFirst)}`}
                        >
                          <input
                            type='checkbox'
                            checked={hadFirst}
                            onChange={(e) => setHadFirst(e.target.checked)}
                          />
                          <span>
                            I&apos;ve had a first Biomagnetic session with
                            Dionna.
                          </span>
                        </label>
                      ) : (
                        <fieldset
                          className={`${styles.group} ${miss(bad.first)}`}
                        >
                          <legend className={styles.groupTitle}>
                            Is this {forChild ? "your child's" : "your"} first
                            visit with Dionna?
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
                                {v
                                  ? "Yes, first visit"
                                  : "No, I've been before"}
                              </label>
                            ))}
                          </div>
                          {firstVisit && (
                            <p className={styles.hint}>
                              You&apos;ll fill out a short intake and consent
                              form in step 3.
                            </p>
                          )}
                        </fieldset>
                      ))}
                  </>
                )}

                {/* ----- Step 2: date and time ----- */}
                {step === 2 && session && (
                  <>
                    <h2 className={styles.paneTitle}>
                      2. Pick a date and time
                    </h2>
                    <p className={styles.paneLead}>
                      Wednesday to Friday, 11am to 5pm, Arizona time. Booked at
                      least 24 hours ahead.
                    </p>
                    <div className={miss(bad.when)}>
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
                          busy={busy}
                        />
                      ) : (
                        <div className={styles.loading} />
                      )}
                    </div>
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
                          invalid={tried && bad.name}
                          value={f.name}
                          onChange={(v) => set("name", v)}
                          autoComplete='name'
                          wide
                        />
                        <Field
                          label='Email'
                          invalid={tried && bad.email}
                          type='email'
                          value={f.email}
                          onChange={(v) => set("email", v)}
                          autoComplete='email'
                        />
                        <Field
                          label='Mobile phone'
                          invalid={tried && bad.phone}
                          type='tel'
                          value={f.phone}
                          onChange={(v) => set("phone", formatPhone(v))}
                          autoComplete='tel'
                          inputMode='tel'
                          placeholder='(602) 555-5555'
                        />
                      </div>
                    </div>

                    {forChild && (
                      <div className={styles.block}>
                        <p className={styles.blockTitle}>Your child</p>
                        <div className={styles.fields}>
                          <Field
                            label="Child's name"
                            invalid={tried && bad.childName}
                            value={f.childName}
                            onChange={(v) => set("childName", v)}
                          />
                          <DateSelect
                            label='Date of birth'
                            value={f.childDob}
                            invalid={tried && bad.childDob}
                            onChange={(v) => set("childDob", v)}
                            years={19}
                          />
                        </div>
                        <label
                          className={`${styles.check} ${miss(bad.stayInRoom)}`}
                        >
                          <input
                            type='checkbox'
                            checked={f.stayInRoom}
                            onChange={(e) =>
                              set("stayInRoom", e.target.checked)
                            }
                          />
                          <span>
                            I&apos;m the parent or guardian, and I&apos;ll stay
                            in the room for the whole session.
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
                              <DateSelect
                                label='Date of birth'
                                value={f.dob}
                                onChange={(v) => set("dob", v)}
                                invalid={tried && bad.dob}
                              />
                            )}
                            {forChild && (
                              <DateSelect
                                label='Your date of birth'
                                value={f.dob}
                                onChange={(v) => set("dob", v)}
                                invalid={tried && bad.dob}
                              />
                            )}
                            <Field
                              label='Occupation (optional)'
                              value={f.occupation}
                              onChange={(v) => set("occupation", v)}
                              optional
                            />
                            <AddressField
                              label='Home address (optional)'
                              value={f.address}
                              onChange={(v) => set("address", v)}
                              autoComplete='street-address'
                              placeholder='Start typing your address'
                              classes={{
                                field: `${styles.field} ${styles.wide}`,
                                label: styles.label,
                                input: styles.input,
                              }}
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
                              invalid={tried && bad.goal1}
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
                            Check any that apply
                            {forChild ? " to your child" : ""}
                          </legend>
                          <div className={styles.checkGrid}>
                            {[...STOP_CONDITIONS, ...OTHER_CONDITIONS].map(
                              (c) => (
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
                              ),
                            )}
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
                                Biomagnetic sessions aren&apos;t suitable with
                                an implanted electronic medical device or during
                                pregnancy. Dionna can talk through what might
                                suit you instead.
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
                                  onChange={() =>
                                    setDiagnoses((l) => toggle(l, c))
                                  }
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
                          <div
                            className={`${styles.fields} ${styles.emFields}`}
                          >
                            <Field
                              label='Name'
                              value={f.emName}
                              invalid={tried && bad.emName}
                              onChange={(v) => set("emName", v)}
                            />
                            <label className={styles.field}>
                              <span className={styles.label}>Relation</span>
                              <select
                                className={`${styles.input} ${styles.select} ${tried && bad.emRelation ? styles.inputMissing : ""}`}
                                value={f.emRelation}
                                onChange={(e) =>
                                  set("emRelation", e.target.value)
                                }
                                aria-invalid={
                                  (tried && bad.emRelation) || undefined
                                }
                                required
                              >
                                <option value='' disabled>
                                  Choose one
                                </option>
                                {RELATIONS.map((r) => (
                                  <option key={r} value={r}>
                                    {r}
                                  </option>
                                ))}
                              </select>
                            </label>
                            <Field
                              label='Phone'
                              type='tel'
                              value={f.emPhone}
                              invalid={tried && bad.emPhone}
                              onChange={(v) => set("emPhone", formatPhone(v))}
                              inputMode='tel'
                              placeholder='(602) 555-5555'
                            />
                          </div>
                        </div>

                        <div className={styles.block}>
                          <p className={styles.blockTitle}>Consent</p>
                          <div className={styles.waiver}>
                            {CONSENT.map((text) => (
                              <p key={text}>{text}</p>
                            ))}
                          </div>
                          <label
                            className={`${styles.check} ${miss(bad.waiver)}`}
                          >
                            <input
                              type='checkbox'
                              checked={f.waiver}
                              onChange={(e) => set("waiver", e.target.checked)}
                            />
                            <span>{CONSENT_AGREE}</span>
                          </label>

                          <p className={styles.subLabel}>{PHOTO_QUESTION}</p>
                          <div className={`${styles.chips} ${miss(bad.photo)}`}>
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
                            invalid={tried && bad.signature}
                            signature
                            wide
                          />
                          {f.signature.trim() && bad.signature && (
                            <p className={styles.signHint}>
                              {f.name.trim()
                                ? `Please type your full name exactly as above: ${f.name.trim()}`
                                : "Please fill in your full name at the top first."}
                            </p>
                          )}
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
                        : fullNow
                          ? `Pay the full ${money(dueToday)} today, and there's nothing left to pay at your visit.`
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

                    {!isZoom && session.deposit < session.price && (
                      <div className={styles.block}>
                        <p className={styles.blockTitle}>
                          How would you like to pay?
                        </p>
                        <div className={styles.options}>
                          {[false, true].map((full) => (
                            <label
                              key={String(full)}
                              className={`${styles.option} ${payInFull === full ? styles.optionOn : ""}`}
                            >
                              <input
                                type='radio'
                                name='payInFull'
                                className={styles.radio}
                                checked={payInFull === full}
                                onChange={() => setPayInFull(full)}
                              />
                              <span className={styles.optionTop}>
                                <span className={styles.optionName}>
                                  {full ? "Pay in full" : "Pay the deposit"}
                                </span>
                                <span className={styles.optionPrice}>
                                  {money(
                                    full ? session.price : session.deposit,
                                  )}
                                </span>
                              </span>
                              <span className={styles.optionMeta}>
                                {full
                                  ? "Nothing to pay at your visit"
                                  : `${money(session.price - session.deposit)} at your visit`}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className={styles.block}>
                      <p className={styles.blockTitle}>Payment</p>
                      <SquareCard onReady={onCardReady} />
                      <p className={styles.secure}>
                        Payments go through Square, and your card number never
                        touches this site. HSA and FSA cards work like any card.
                      </p>
                    </div>

                    <div className={styles.block}>
                      <p className={styles.policy}>
                        {POLICY}
                        {fullNow && (
                          <>
                            <br />
                            <br />
                            {FULL_PAYMENT_POLICY}
                          </>
                        )}
                      </p>
                      <label className={`${styles.check} ${miss(bad.agree)}`}>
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
              </div>
            </div>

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
                disabled={(step === 3 && stopped) || paying}
                aria-busy={paying}
              >
                {step === 4
                  ? paying
                    ? "Booking…"
                    : `Pay ${money(dueToday)} and book`
                  : "Continue"}
                <span className={styles.btnCircle} aria-hidden='true'>
                  <Arrow className={styles.btnArrow} />
                </span>
              </button>
            </div>
            {step === 4 && payError && (
              <div className={styles.payError} role='alert'>
                <p>{payError.text}</p>
                {payError.taken && (
                  <button
                    type='button'
                    className={styles.edit}
                    onClick={() => {
                      setTime(null);
                      setPayError(null);
                      go(2);
                    }}
                  >
                    Pick another time
                  </button>
                )}
              </div>
            )}
            {tried && !okFor[step] && (
              <p className={styles.error} role='alert'>
                {step === 1 &&
                  "Please choose a session and answer the questions above."}
                {step === 2 && "Please pick a day and a time."}
                {step === 3 &&
                  "Please fill in the fields that aren't marked optional, agree to the consent, and sign with your full name as above."}
                {step === 4 &&
                  (cardReady
                    ? "Please agree to the deposit policy."
                    : "The card form isn't ready yet.")}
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
  invalid,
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
  /** Still needed after a Continue: rings the box in pulsing red. */
  invalid?: boolean;
  autoComplete?: string;
  inputMode?: "numeric" | "text" | "tel";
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
          className={`${styles.input} ${signature ? styles.signature : ""} ${invalid ? styles.inputMissing : ""}`}
          type={type}
          value={value}
          required={!optional}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
          {...rest}
        />
      )}
    </label>
  );
}

/* ---------- A date of birth, as month, day and year menus ---------- */
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const daysIn = (month: number, year: number) =>
  new Date(year || 2000, month, 0).getDate();

/** Three menus that add up to one YYYY-MM-DD value, the same format the
 *  date box gave. The value is only passed up once all three are picked;
 *  until then it's "", so the step still counts it as missing. `years` is
 *  how many years back the Year menu goes, newest first. */
function DateSelect({
  label,
  value,
  onChange,
  invalid,
  years = 100,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
  years?: number;
}) {
  const id = useId();
  const [y0, m0, d0] = value ? value.split("-").map(Number) : [0, 0, 0];
  const [parts, setParts] = useState({ m: m0, d: d0, y: y0 });
  const thisYear = new Date().getFullYear();
  const maxDay = daysIn(parts.m || 1, parts.y);

  const pick = (key: "m" | "d" | "y", v: number) => {
    const next = { ...parts, [key]: v };
    // A day past the end of the new month (Feb 30) is cleared.
    if (next.d > daysIn(next.m || 1, next.y)) next.d = 0;
    setParts(next);
    onChange(
      next.m && next.d && next.y
        ? `${next.y}-${pad(next.m)}-${pad(next.d)}`
        : "",
    );
  };

  const cls = `${styles.input} ${styles.select} ${invalid ? styles.inputMissing : ""}`;

  return (
    <div className={styles.field} role='group' aria-labelledby={id}>
      <span id={id} className={styles.label}>
        {label}
      </span>
      <div className={styles.dateRow}>
        <select
          className={cls}
          value={parts.m || ""}
          onChange={(e) => pick("m", Number(e.target.value))}
          aria-label='Month'
          aria-invalid={invalid || undefined}
          required
        >
          <option value='' disabled>
            Month
          </option>
          {MONTHS.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select
          className={cls}
          value={parts.d || ""}
          onChange={(e) => pick("d", Number(e.target.value))}
          aria-label='Day'
          aria-invalid={invalid || undefined}
          required
        >
          <option value='' disabled>
            Day
          </option>
          {Array.from({ length: maxDay }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              {i + 1}
            </option>
          ))}
        </select>
        <select
          className={cls}
          value={parts.y || ""}
          onChange={(e) => pick("y", Number(e.target.value))}
          aria-label='Year'
          aria-invalid={invalid || undefined}
          required
        >
          <option value='' disabled>
            Year
          </option>
          {Array.from({ length: years }, (_, i) => thisYear - i).map((yr) => (
            <option key={yr} value={yr}>
              {yr}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
