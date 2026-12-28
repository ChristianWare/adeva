"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import SquareCard, {
  type CardHandle,
} from "@/components/BookPage/BookWizard/SquareCard";
import {
  PAY_METHODS,
  addDays,
  adminTimes,
  money,
  offDayOf,
  spanText,
  type PayMethod,
} from "@/lib/admin/data";
import {
  SESSIONS,
  sessionById,
  type SessionId,
} from "@/lib/bookingConfig";
import { formatDay, weekday } from "@/lib/bookingTimes";
import { blocksOn, daysText, timesOn } from "@/lib/hours";
import { useAdmin } from "../store";
import { sessionTotals } from "@/lib/discounts";
import DiscountCodeField, {
  type AppliedCode,
} from "@/components/shared/DiscountCode/DiscountCodeField";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import DateField from "../DateField/DateField";
import TimePick from "./TimePick";
import LeaveGuard, {
  releaseLeaveGuard,
} from "@/components/shared/LeaveGuard/LeaveGuard";
import { typePhone } from "@/lib/phoneInput";

type Deposit = "paid" | "skip" | "link" | "card";

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** For bookings that come in by text, phone or in person. Saved for real:
 *  the time is taken on the website too, and the client can be emailed
 *  their confirmation. */
export default function NewBooking() {
  const admin = useAdmin();
  const { clients, bookings, timeOff, hours, today } = admin;
  const router = useRouter();

  const [who, setWho] = useState("new");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [hadFirst, setHadFirst] = useState(false);
  const [sessionId, setSessionId] = useState<SessionId>("bio-first");
  // For a child: the client is the parent, and the child's name goes on
  // the booking. Always asked for a Babies & Children session.
  const [forChild, setForChild] = useState(false);
  const [childName, setChildName] = useState("");
  const [childDob, setChildDob] = useState("");
  const [location, setLocation] = useState<"studio" | "zoom">("studio");
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [deposit, setDeposit] = useState<Deposit>("skip");
  // Family or a favor: nothing to pay.
  const [noCharge, setNoCharge] = useState(false);
  // A price of her own for this one booking, in place of the usual.
  const [ownPrice, setOwnPrice] = useState(false);
  const [ownPriceText, setOwnPriceText] = useState("");
  // A discount code, checked for one session on one day.
  const [discount, setDiscount] = useState<AppliedCode | null>(null);
  const [method, setMethod] = useState<PayMethod | "">("");
  // For a link or a card: the deposit, or all of it.
  const [payKind, setPayKind] = useState<"deposit" | "full">("deposit");
  const card = useRef<CardHandle | null>(null);
  const [cardReady, setCardReady] = useState(false);
  const onCardReady = useCallback((handle: CardHandle | null) => {
    card.current = handle;
    setCardReady(Boolean(handle));
  }, []);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Every client, by name.
  const saved = [...clients].sort((a, z) => a.name.localeCompare(z.name));
  const picked = saved.find((c) => c.id === who);
  const emailTo = who === "new" ? email.trim() : (picked?.email ?? "");
  const canEmail = looksLikeEmail(emailTo);

  // Typed as new, but the email is already someone's: the booking goes
  // under them, as they're saved.
  const sameEmail =
    who === "new" && looksLikeEmail(email.trim())
      ? saved.find((c) => c.email.toLowerCase() === email.trim().toLowerCase())
      : undefined;

  const s = sessionById(sessionId)!;
  const askChild = Boolean(s.childOnly) || forChild;
  const child =
    askChild && childName.trim()
      ? { name: childName.trim(), dob: childDob }
      : null;
  const zoom = Boolean(s.zoom) && location === "zoom";
  const times = day ? adminTimes(day, s.length, bookings, timeOff, hours) : [];
  const usual = times.filter((t) => !t.why).length;
  const dayOff = day ? offDayOf(day, timeOff) : undefined;
  const blocks = day ? blocksOn(day, timeOff) : [];
  const dayHint = !day
    ? `Open days are ${daysText(hours.days)}. You can book any day.`
    : dayOff
      ? `Time off (${dayOff.label}). You can still book it.`
      : !timesOn(hours, weekday(day))
        ? "You're closed that day. You can still book it."
        : blocks.length
          ? `Time off ${blocks.map((b) => `${spanText(b.start, b.end)} (${b.label})`).join(", ")}. ${usual} open time${usual === 1 ? "" : "s"}.`
          : usual === 0
            ? "Your hours are full that day. Other times are under the time."
            : `${formatDay(day, true)}: ${usual} open time${usual === 1 ? "" : "s"}.`;

  // Anything filled in yet? Then leaving the page asks first.
  const started =
    who !== "new" ||
    Boolean(name.trim() || email.trim() || phone || day || time) ||
    Boolean(note.trim()) ||
    Boolean(childName.trim() || childDob) ||
    forChild ||
    hadFirst ||
    sessionId !== "bio-first" ||
    location !== "studio" ||
    deposit !== "skip" ||
    noCharge ||
    ownPrice ||
    !notify;

  // A code is only good for what it was checked for.
  const codeKey = `${sessionId}|${day}`;
  // Her own price: whole dollars, $1 or more (free is the No charge
  // switch). A code isn't used with it.
  const pricing = ownPrice && !noCharge;
  const typedPrice = /^\d{1,4}$/.test(ownPriceText.trim())
    ? Number(ownPriceText.trim())
    : 0;
  const custom = pricing && typedPrice >= 1 ? typedPrice : null;
  const code =
    !noCharge && !pricing && discount?.key === codeKey ? discount : null;
  const totals = sessionTotals(
    custom ?? s.price,
    s.deposit,
    zoom,
    code?.rule ?? null,
  );
  const price = totals.price;
  const usually = price !== s.price ? ` (usually ${money(s.price)})` : "";
  // Zoom sessions are always paid in full.
  const kind = zoom || s.deposit >= price ? "full" : payKind;
  const amount = kind === "full" ? price : s.deposit;
  // A code that covers it all: nothing to take.
  const covered = Boolean(code) && price === 0;

  const ready =
    Boolean(day && time) &&
    (!pricing || custom !== null) &&
    (noCharge || covered || deposit !== "paid" || Boolean(method)) &&
    (noCharge || covered || deposit !== "card" || cardReady) &&
    (who !== "new" ||
      (name.trim().length > 1 &&
        phone.replace(/\D/g, "").length === 10 &&
        (!email.trim() || looksLikeEmail(email.trim()))));

  const save = async () => {
    if (!ready || saving) return;
    setSaving(true);
    setError("");

    // A card typed in now is turned into a one-time token first; the
    // booking is only saved if the card goes through.
    let cardToken = "";
    if (deposit === "card" && !noCharge && !covered) {
      const contact = who === "new" ? { name, email, phone } : picked;
      const [givenName, ...rest] = (contact?.name ?? "").trim().split(/\s+/);
      const tokenized = await card.current!.tokenize({
        amount: amount.toFixed(2),
        currencyCode: "USD",
        intent: "CHARGE",
        customerInitiated: true,
        sellerKeyedIn: true,
        billingContact: {
          givenName,
          familyName: rest.join(" "),
          email: contact?.email ?? "",
          phone: contact?.phone ?? "",
        },
      });
      if ("error" in tokenized) {
        setError(tokenized.error);
        setSaving(false);
        return;
      }
      cardToken = tokenized.token;
    }

    const result = await admin.createBooking({
      clientId: who === "new" ? null : who,
      newClient:
        who === "new"
          ? { name: name.trim(), email: email.trim(), phone, hadFirst }
          : null,
      child,
      price: custom,
      sessionId,
      location: zoom ? "zoom" : "studio",
      day,
      time: Number(time),
      deposit: noCharge || covered || deposit === "skip" ? "none" : deposit,
      payKind: kind,
      cardToken,
      payMethod: deposit === "paid" && method ? method : null,
      note: note.trim(),
      notify: notify && canEmail,
      noCharge,
      code: code?.code ?? "",
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    admin.toast(
      [
        "Booking added",
        noCharge ? "no charge" : "",
        !noCharge && !covered && deposit === "card" ? `$${amount} charged` : "",
        !noCharge && deposit === "link" ? "payment link made" : "",
        result.emailed ? "confirmation emailed" : "",
      ]
        .filter(Boolean)
        .join(" · "),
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
                      onChange={(e) => setPhone(typePhone(e.target.value))}
                      autoComplete='off'
                    />
                  </Field>
                  <Field
                    label='Email (optional)'
                    hint={
                      sameEmail
                        ? `This email is already ${sameEmail.name}'s, so the booking goes under ${sameEmail.name}. For their child, add the child's name under Session.`
                        : "Their booking confirmation goes here."
                    }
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
              {!s.childOnly && (
                <label className={`${ui.toggle} ${ui.wide}`}>
                  <span className={ui.toggleText}>
                    This session is for a child
                    <small>
                      The client is the parent. The child&apos;s name shows
                      on your calendar.
                    </small>
                  </span>
                  <input
                    type='checkbox'
                    checked={forChild}
                    onChange={(e) => setForChild(e.target.checked)}
                  />
                  <span className={ui.switch} aria-hidden='true' />
                </label>
              )}
              {askChild && (
                <>
                  <Field
                    label='Child’s name'
                    hint='Shows on your calendar and in the parent’s emails. The client above is the parent.'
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
                </>
              )}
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
              <TimePick
                label='Time'
                hint='You can book inside the 24-hour notice; clients can’t.'
                day={day}
                choices={times}
                value={time}
                onChange={setTime}
              />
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
          <Card title='Payment'>
            <p className={ui.muted} style={{ marginBottom: "1.6rem" }}>
              {noCharge
                ? `Usually ${money(s.price)}. This one is free: nothing is due now or at the visit.`
                : covered
                  ? `Usually ${money(s.price)}. The code covers it: nothing is due.`
                  : zoom
                    ? `Zoom sessions are paid in full: ${money(price)}${usually}.`
                    : s.deposit >= price
                      ? `This session is ${money(price)}${usually}: one payment, no separate deposit.`
                      : `${money(s.deposit)} deposit toward the ${money(price)} session${usually}.`}
            </p>
            <label className={ui.toggle} style={{ marginBottom: "0.8rem" }}>
              <span className={ui.toggleText}>
                No charge
                <small>
                  For family or a favor. Their confirmation says No charge.
                </small>
              </span>
              <input
                type='checkbox'
                checked={noCharge}
                onChange={(e) => setNoCharge(e.target.checked)}
              />
              <span className={ui.switch} aria-hidden='true' />
            </label>
            {!noCharge && (
              <label className={ui.toggle} style={{ marginBottom: "0.8rem" }}>
                <span className={ui.toggleText}>
                  A different price
                  <small>
                    For this booking only. Their emails, payment link and
                    receipt all show it.
                  </small>
                </span>
                <input
                  type='checkbox'
                  checked={ownPrice}
                  onChange={(e) => setOwnPrice(e.target.checked)}
                />
                <span className={ui.switch} aria-hidden='true' />
              </label>
            )}
            {pricing && (
              <div style={{ margin: "0.4rem 0 1.4rem" }}>
                <Field
                  label='Price for this booking ($)'
                  hint={`Whole dollars. Usually ${money(s.price)}. A discount code isn't used with your own price.`}
                >
                  <input
                    className={ui.input}
                    inputMode='numeric'
                    value={ownPriceText}
                    onChange={(e) => setOwnPriceText(e.target.value)}
                    autoComplete='off'
                  />
                </Field>
              </div>
            )}
            {!noCharge && !pricing && (
              <div style={{ margin: "0.4rem 0 1.4rem" }}>
                <DiscountCodeField
                  applied={code}
                  checkFor={{
                    key: codeKey,
                    kind: "session",
                    sessionId,
                    day,
                    admin: true,
                  }}
                  onApply={setDiscount}
                  onRemove={() => setDiscount(null)}
                />
              </div>
            )}
            {!noCharge && !covered && (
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
                  [
                    "link",
                    "Send a payment link",
                    "They pay online. The time is held for them meanwhile.",
                  ],
                  [
                    "card",
                    "Take a card now",
                    "Type in their card while they're on the phone.",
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
              {(deposit === "link" || deposit === "card") && (
                <div>
                  {!zoom && s.deposit < price && (
                    <div
                      className={ui.chips}
                      style={{ margin: "0.4rem 0 1.2rem" }}
                    >
                      {(["deposit", "full"] as const).map((k) => (
                        <button
                          key={k}
                          type='button'
                          className={`${ui.chip} ${payKind === k ? ui.chipOn : ""}`}
                          style={
                            payKind === k
                              ? undefined
                              : { backgroundColor: "var(--secondary4)" }
                          }
                          onClick={() => setPayKind(k)}
                        >
                          {k === "full"
                            ? `Full price ${money(price)}`
                            : `Deposit ${money(s.deposit)}`}
                        </button>
                      ))}
                    </div>
                  )}
                  {deposit === "card" ? (
                    <SquareCard onReady={onCardReady} />
                  ) : (
                    <p className={ui.muted}>
                      A {money(amount)} link is made when you add the booking.
                      {canEmail
                        ? " It goes in their confirmation email, and you can copy it to text them."
                        : " Copy it from the booking to text them."}
                    </p>
                  )}
                </div>
              )}
            </div>
            )}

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
                {saving
                  ? deposit === "card" && !noCharge && !covered
                    ? "Charging…"
                    : "Adding…"
                  : deposit === "card" && !noCharge && !covered
                    ? `Charge ${money(amount)} and add booking`
                    : "Add booking"}
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
