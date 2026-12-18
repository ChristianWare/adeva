"use client";

import { useState } from "react";
import { PAY_METHODS, type AdminEvent, type PayMethod } from "@/lib/admin/data";
import { useAdmin } from "../store";
import { Field, Toggle } from "../ui";
import ui from "../ui.module.css";
import styles from "./Events.module.css";
import { typePhone } from "@/lib/phoneInput";

/** Events > Add someone: Dionna puts someone on the list herself (family,
 *  a friend, someone who paid her in person). Nothing is charged. */
export default function AddAttendee({
  event: e,
  onDone,
  onCancel,
}: {
  event: AdminEvent;
  onDone: () => void;
  onCancel: () => void;
}) {
  const admin = useAdmin();
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [guestNames, setGuestNames] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [noCharge, setNoCharge] = useState(true);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PayMethod | "">("");
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const left = e.spots !== undefined ? e.spots - (e.sold ?? 0) : null;
  const guests = Array.from(
    { length: quantity - 1 },
    (_, i) => guestNames[i] ?? "",
  );
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const paidOk =
    noCharge || (Number(amount.replace(/[$,\s]/g, "")) > 0 && Boolean(method));
  const ready = name.trim().length > 1 && paidOk;

  const save = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/admin/events/${encodeURIComponent(e.id)}/attendees`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim(),
            phone: phone.trim(),
            quantity,
            guests: guests.map((g) => g.trim()),
            amount: noCharge ? "" : amount,
            method: noCharge ? null : method,
            notify: notify && hasEmail,
          }),
        },
      );
      const data = (await res.json().catch(() => null)) as {
        emailed?: boolean;
        error?: string;
      } | null;
      if (!res.ok) {
        setError(data?.error ?? "They couldn't be added. Please try again.");
        setBusy(false);
        return;
      }
      await admin.refresh();
      admin.toast(
        [
          `${name.trim().split(" ")[0]} added`,
          data?.emailed ? "confirmation emailed" : "",
        ]
          .filter(Boolean)
          .join(" · "),
      );
      onDone();
    } catch {
      setError("Couldn't reach the site. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <div className={styles.addBox}>
      <p className={styles.addTitle}>Add someone to {e.title}</p>
      <div className={ui.fields}>
        <Field label='Full name'>
          <input
            className={ui.input}
            value={name}
            onChange={(ev) => setName(ev.target.value)}
            autoComplete='off'
          />
        </Field>
        <Field
          label='Spots'
          hint={
            left === null
              ? undefined
              : quantity > left
                ? `That's more than the ${Math.max(0, left)} left. They'll still be added.`
                : `${left} left.`
          }
        >
          <select
            className={ui.input}
            value={quantity}
            onChange={(ev) => setQuantity(Number(ev.target.value))}
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </Field>
        {guests.map((g, i) => (
          <Field key={i} label={`Guest ${i + 2} (optional)`}>
            <input
              className={ui.input}
              value={g}
              onChange={(ev) =>
                setGuestNames((list) => {
                  const next = [...list];
                  next[i] = ev.target.value;
                  return next;
                })
              }
              autoComplete='off'
            />
          </Field>
        ))}
        <Field label='Email (optional)'>
          <input
            className={ui.input}
            type='email'
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            autoComplete='off'
          />
        </Field>
        <Field label='Mobile phone (optional)'>
          <input
            className={ui.input}
            type='tel'
            inputMode='tel'
            placeholder='(602) 555-5555'
            value={phone}
            onChange={(ev) => setPhone(typePhone(ev.target.value))}
            autoComplete='off'
          />
        </Field>
      </div>

      <div style={{ marginTop: "1.4rem" }}>
        <Toggle
          title='No charge'
          note='Family, a friend or a favor: nothing is paid.'
          checked={noCharge}
          onChange={setNoCharge}
        />
      </div>
      {!noCharge && (
        <div className={ui.fields} style={{ marginTop: "1rem" }}>
          <Field label='They paid you'>
            <span className={ui.prefix}>
              <span>$</span>
              <input
                className={ui.input}
                inputMode='decimal'
                value={amount}
                onChange={(ev) => setAmount(ev.target.value)}
              />
            </span>
          </Field>
          <Field label='Paid by'>
            <select
              className={ui.input}
              value={method}
              onChange={(ev) => setMethod(ev.target.value as PayMethod)}
            >
              <option value=''>Choose how</option>
              {PAY_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
        </div>
      )}
      <Toggle
        title='Email them a confirmation'
        note={
          hasEmail
            ? `The "You're in" email, to ${email.trim()}.`
            : "Add their email to send one."
        }
        checked={notify && hasEmail}
        onChange={setNotify}
      />

      {error && (
        <p className={ui.formError} role='alert'>
          {error}
        </p>
      )}
      <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
        <button
          type='button'
          className={ui.btn}
          disabled={!ready || busy}
          onClick={save}
        >
          {busy ? "Adding…" : "Add to the list"}
        </button>
        <button
          type='button'
          className={`${ui.btn} ${ui.ghost}`}
          onClick={onCancel}
        >
          Never mind
        </button>
      </div>
    </div>
  );
}
