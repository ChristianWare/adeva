"use client";

import { useState } from "react";
import type { Client } from "@/lib/admin/data";
import { typePhone } from "@/lib/phoneInput";
import { useAdmin } from "../store";
import { Field, Toggle } from "../ui";
import ui from "../ui.module.css";

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/** The Contact card while editing: name, mobile, email and whether
 *  they've had a first Biomagnetic session (so follow-ups are open).
 *  What came from their signed intake form isn't changed here. */
export default function ClientEdit({
  client: c,
  firstHere,
  onDone,
}: {
  client: Client;
  /** They've had a first Biomagnetic session booked here. */
  firstHere: boolean;
  onDone: () => void;
}) {
  const admin = useAdmin();
  const [name, setName] = useState(c.name);
  const [phone, setPhone] = useState(typePhone(c.phone));
  const [email, setEmail] = useState(c.email);
  const [prior, setPrior] = useState(Boolean(c.priorFirstSession));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const problem =
    name.trim().length < 2
      ? "Please add their name."
      : phone.replace(/\D/g, "").length !== 10
        ? "Please add a 10-digit mobile number."
        : email.trim() && !looksLikeEmail(email.trim())
          ? "That email doesn't look right."
          : "";

  const save = async () => {
    if (saving) return;
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError("");
    const done = await admin.saveClient(c.id, {
      name: name.trim(),
      phone,
      email: email.trim(),
      priorFirstSession: prior,
    });
    setSaving(false);
    if (!done.ok) {
      setError(done.error);
      return;
    }
    onDone();
  };

  return (
    <div>
      <div className={ui.fields}>
        <Field label='Full name' wide>
          <input
            className={ui.input}
            value={name}
            maxLength={120}
            autoComplete='off'
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
          />
        </Field>
        <Field label='Mobile'>
          <input
            className={ui.input}
            value={phone}
            inputMode='tel'
            placeholder='(602) 555-5555'
            onChange={(e) => {
              setPhone(typePhone(e.target.value));
              setError("");
            }}
          />
        </Field>
        <Field
          label='Email (optional)'
          hint='Confirmations and reminders go here.'
        >
          <input
            className={ui.input}
            type='email'
            value={email}
            autoComplete='off'
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
          />
        </Field>
      </div>

      <div style={{ marginTop: "1.6rem" }}>
        {firstHere ? (
          <p className={ui.muted}>
            They&apos;ve had a first Biomagnetic session here, so follow-ups are
            open.
          </p>
        ) : (
          <Toggle
            title='Has already had a first session'
            note='Before the website, or somewhere else. Opens Biomagnetic follow-ups for them.'
            checked={prior}
            onChange={setPrior}
          />
        )}
      </div>

      <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
        Date of birth, health and the other answers come from their signed
        intake form, so they can only be changed by signing a new one.
      </p>

      {error && (
        <p
          className={ui.muted}
          role='alert'
          style={{ marginTop: "1.2rem", color: "#9b3b2a" }}
        >
          {error}
        </p>
      )}

      <div className={ui.btnRow} style={{ marginTop: "1.6rem" }}>
        <button
          type='button'
          className={ui.btn}
          disabled={saving}
          onClick={save}
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button
          type='button'
          className={`${ui.btn} ${ui.ghost}`}
          disabled={saving}
          onClick={onDone}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
