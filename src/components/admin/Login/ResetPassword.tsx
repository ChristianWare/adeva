"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { MIN_PASSWORD } from "@/lib/admin/passwordRules";
import { IconEye } from "../icons";
import { LoginFrame } from "./Login";
import { useAppPage } from "../useAppPage";
import styles from "./Login.module.css";

/** The page the "Forgot password?" email links to: set a new password. */
export default function ResetPassword() {
  const key = useSearchParams().get("key") ?? "";
  const [state, setState] = useState<"checking" | "ok" | "gone" | "done">(
    "checking",
  );
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useAppPage();

  useEffect(() => {
    let live = true;
    fetch(`/api/admin/reset?key=${encodeURIComponent(key)}`, {
      cache: "no-store",
    })
      .then(async (r) => {
        if (!live) return;
        const data = (await r.json().catch(() => null)) as {
          name?: string;
        } | null;
        if (r.ok && data?.name) {
          setName(data.name.split(" ")[0]);
          setState("ok");
        } else setState("gone");
      })
      .catch(() => live && setState("gone"));
    return () => {
      live = false;
    };
  }, [key]);

  const short = password.length > 0 && password.length < MIN_PASSWORD;
  const differ = again.length > 0 && again !== password;
  const ready = password.length >= MIN_PASSWORD && again === password;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "finish", key, password }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (res.ok) setState("done");
      else
        setError(data?.error ?? "That didn't work just now. Please try again.");
    } catch {
      setError("Couldn't reach the site. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <LoginFrame
      title={state === "done" ? "Password set" : "Set a new password"}
      lead={
        state === "ok"
          ? `Hi ${name}. Choose a new password for your admin login.`
          : state === "done"
            ? "Every other device signed in with your login has been signed out."
            : state === "gone"
              ? "This link has run out or was already used."
              : "Checking your link…"
      }
      back={{ href: "/login", text: "Back to sign in" }}
    >
      {state === "done" && (
        <div className={styles.form}>
          <Link href='/login' className={styles.submit}>
            Sign in
          </Link>
        </div>
      )}
      {state === "gone" && (
        <div className={styles.form}>
          <p className={styles.hint}>
            Links work for 30 minutes, once. You can ask for a new one.
          </p>
          <Link href='/login/forgot' className={styles.submit}>
            Email me a new link
          </Link>
        </div>
      )}
      {state === "ok" && (
        <form className={styles.form} onSubmit={submit} noValidate>
          <label className={styles.field}>
            <span className={styles.label}>New password</span>
            <span className={styles.passWrap}>
              <input
                className={styles.input}
                type={show ? "text" : "password"}
                autoComplete='new-password'
                value={password}
                aria-invalid={short || undefined}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
              />
              <button
                type='button'
                className={styles.eye}
                aria-label={show ? "Hide passwords" : "Show passwords"}
                aria-pressed={show}
                onClick={() => setShow((v) => !v)}
              >
                <IconEye />
              </button>
            </span>
            <span className={styles.hint}>
              At least {MIN_PASSWORD} characters. A short sentence is easy to
              remember.
            </span>
          </label>
          <label className={styles.field}>
            <span className={styles.label}>New password again</span>
            <input
              className={styles.input}
              type={show ? "text" : "password"}
              autoComplete='new-password'
              value={again}
              aria-invalid={differ || undefined}
              onChange={(e) => {
                setAgain(e.target.value);
                setError("");
              }}
            />
            {differ && (
              <span className={styles.hint}>These don&apos;t match yet.</span>
            )}
          </label>
          {error && (
            <p className={styles.error} role='alert'>
              {error}
            </p>
          )}
          <button
            type='submit'
            className={styles.submit}
            disabled={!ready || busy}
          >
            {busy ? "Saving…" : "Set new password"}
          </button>
        </form>
      )}
    </LoginFrame>
  );
}
