"use client";

import { useState, type FormEvent } from "react";
import { LoginFrame } from "./Login";
import { useAppPage } from "../useAppPage";
import styles from "./Login.module.css";

/** "Forgot password?": a link to set a new one goes to the login's email.
 *  The answer is the same whether or not the login exists. */
export default function ForgotPassword() {
  const [who, setWho] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  useAppPage();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !who.trim()) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", who }),
      });
      if (res.ok) setSent(true);
      else setError("That didn't work just now. Please try again.");
    } catch {
      setError("Couldn't reach the site. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <LoginFrame
      title='Forgot your password?'
      lead='Enter your username or email, and we’ll email you a link to set a new one.'
      back={{ href: "/login", text: "Back to sign in" }}
    >
      {sent ? (
        <div className={styles.form}>
          <p className={styles.note} role='status'>
            If that matches a login with an email on file, a link is on its way.
            It works for 30 minutes.
          </p>
          <p className={styles.hint}>
            Nothing after a few minutes? Check your spam folder. If your login
            has no email yet, ask site support to reset your password.
          </p>
        </div>
      ) : (
        <form className={styles.form} onSubmit={submit} noValidate>
          <label className={styles.field}>
            <span className={styles.label}>Username or email</span>
            <input
              className={styles.input}
              name='who'
              autoComplete='username'
              autoCapitalize='none'
              spellCheck={false}
              value={who}
              onChange={(e) => {
                setWho(e.target.value);
                setError("");
              }}
            />
          </label>
          {error && (
            <p className={styles.error} role='alert'>
              {error}
            </p>
          )}
          <button
            type='submit'
            className={styles.submit}
            disabled={!who.trim() || busy}
          >
            {busy ? "Sending…" : "Email me a link"}
          </button>
        </form>
      )}
    </LoginFrame>
  );
}
