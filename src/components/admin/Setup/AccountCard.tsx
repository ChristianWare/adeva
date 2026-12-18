"use client";

import { useEffect, useState } from "react";
import { MIN_PASSWORD } from "@/lib/admin/passwordRules";
import { useAdmin } from "../store";
import { Card, Field } from "../ui";
import ui from "../ui.module.css";
import styles from "./Setup.module.css";

/** Settings > Your login: this login's email (where codes and "Forgot
 *  password?" links go) and changing the password. Both need a code from
 *  that email (lib/admin/account.ts). */

type Account = { username: string; name: string; email: string };

async function post<T>(
  body: object,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch("/api/admin/account", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as
      (T & { error?: string }) | null;
    if (!res.ok || !data) {
      return {
        ok: false,
        error: data?.error ?? "That didn't work just now. Please try again.",
      };
    }
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      error: "Couldn't reach the site. Check your connection and try again.",
    };
  }
}

export default function AccountCard() {
  const { toast } = useAdmin();
  const [account, setAccount] = useState<Account | null>(null);

  // The email: typing a new one, then its code.
  const [emailStep, setEmailStep] = useState<"idle" | "typing" | "code">(
    "idle",
  );
  const [newEmail, setNewEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState("");

  // The password: the three fields, then its code.
  const [passStep, setPassStep] = useState<"idle" | "typing" | "code">("idle");
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [passCode, setPassCode] = useState("");
  const [passBusy, setPassBusy] = useState(false);
  const [passError, setPassError] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/admin/account", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { account: Account } | null) => {
        if (live && data?.account) setAccount(data.account);
      })
      .catch(() => null);
    return () => {
      live = false;
    };
  }, []);

  const sendEmailCode = async () => {
    setEmailBusy(true);
    setEmailError("");
    const got = await post({ action: "email-start", email: newEmail });
    setEmailBusy(false);
    if (!got.ok) return setEmailError(got.error);
    setEmailCode("");
    setEmailStep("code");
  };
  const confirmEmail = async () => {
    setEmailBusy(true);
    setEmailError("");
    const got = await post<{ email: string }>({
      action: "email-confirm",
      code: emailCode,
    });
    setEmailBusy(false);
    if (!got.ok) return setEmailError(got.error);
    setAccount((a) => a && { ...a, email: got.data.email });
    setEmailStep("idle");
    setNewEmail("");
    toast("Email saved");
  };

  const short = next.length > 0 && next.length < MIN_PASSWORD;
  const differ = again.length > 0 && again !== next;
  const passReady =
    current.length > 0 && next.length >= MIN_PASSWORD && again === next;

  const sendPassCode = async () => {
    setPassBusy(true);
    setPassError("");
    const got = await post({
      action: "password-start",
      current,
      password: next,
    });
    setPassBusy(false);
    if (!got.ok) return setPassError(got.error);
    setPassCode("");
    setPassStep("code");
  };
  const confirmPass = async () => {
    setPassBusy(true);
    setPassError("");
    const got = await post({ action: "password-confirm", code: passCode });
    setPassBusy(false);
    if (!got.ok) return setPassError(got.error);
    setPassStep("idle");
    setCurrent("");
    setNext("");
    setAgain("");
    setPassCode("");
    toast("Password changed · other devices signed out");
  };
  const cancelPass = () => {
    setPassStep("idle");
    setCurrent("");
    setNext("");
    setAgain("");
    setPassCode("");
    setPassError("");
  };

  const codeField = (
    value: string,
    set: (v: string) => void,
    label: string,
  ) => (
    <Field label={label}>
      <input
        className={`${ui.input} ${styles.code}`}
        inputMode='numeric'
        autoComplete='one-time-code'
        maxLength={6}
        value={value}
        onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
      />
    </Field>
  );

  if (!account) {
    return (
      <Card title='Your login'>
        <p className={ui.muted}>Loading…</p>
      </Card>
    );
  }

  return (
    <Card title='Your login'>
      <dl className={ui.dl}>
        <div>
          <dt>Username</dt>
          <dd>{account.username}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>
            {account.email || "None yet"}
            <span className={styles.accountNote}>
              Codes and &ldquo;Forgot password?&rdquo; links go here.
            </span>
          </dd>
        </div>
      </dl>

      {emailStep === "idle" && (
        <div className={ui.btnRow} style={{ marginTop: "1.4rem" }}>
          <button
            type='button'
            className={`${ui.btn} ${ui.ghost} ${ui.small}`}
            onClick={() => {
              setEmailStep("typing");
              setEmailError("");
            }}
          >
            {account.email ? "Change email" : "Add your email"}
          </button>
        </div>
      )}
      {emailStep !== "idle" && (
        <div className={styles.accountBox}>
          {emailStep === "typing" ? (
            <Field label='Your email'>
              <input
                className={ui.input}
                type='email'
                autoComplete='email'
                value={newEmail}
                onChange={(e) => {
                  setNewEmail(e.target.value);
                  setEmailError("");
                }}
              />
            </Field>
          ) : (
            <>
              <p className={ui.muted}>
                We emailed a 6-digit code to{" "}
                <span className={ui.strong}>{newEmail.trim()}</span>. Enter it
                here to save this email.
              </p>
              {codeField(emailCode, setEmailCode, "Code")}
            </>
          )}
          {emailError && (
            <p className={ui.formError} role='alert'>
              {emailError}
            </p>
          )}
          <div className={ui.btnRow} style={{ marginTop: "1.2rem" }}>
            {emailStep === "typing" ? (
              <button
                type='button'
                className={ui.btn}
                disabled={!newEmail.trim() || emailBusy}
                onClick={sendEmailCode}
              >
                {emailBusy ? "Sending…" : "Email me a code"}
              </button>
            ) : (
              <>
                <button
                  type='button'
                  className={ui.btn}
                  disabled={emailCode.length !== 6 || emailBusy}
                  onClick={confirmEmail}
                >
                  {emailBusy ? "Checking…" : "Save email"}
                </button>
                <button
                  type='button'
                  className={`${ui.btn} ${ui.ghost}`}
                  disabled={emailBusy}
                  onClick={sendEmailCode}
                >
                  Send a new code
                </button>
              </>
            )}
            <button
              type='button'
              className={`${ui.btn} ${ui.ghost}`}
              onClick={() => {
                setEmailStep("idle");
                setEmailError("");
              }}
            >
              Never mind
            </button>
          </div>
        </div>
      )}

      <div className={styles.accountSection}>
        <p className={styles.accountTitle}>Password</p>
        {!account.email ? (
          <p className={ui.muted}>
            Add your email above first. Changing your password needs a code sent
            there.
          </p>
        ) : passStep === "idle" ? (
          <>
            <p className={ui.muted}>
              Changing it signs out every other device using your login.
            </p>
            <div className={ui.btnRow} style={{ marginTop: "1.2rem" }}>
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                onClick={() => setPassStep("typing")}
              >
                Change password
              </button>
            </div>
          </>
        ) : (
          <div className={styles.accountBox}>
            {passStep === "typing" ? (
              <div className={ui.fields}>
                <Field label='Current password' wide>
                  <input
                    className={ui.input}
                    type={show ? "text" : "password"}
                    autoComplete='current-password'
                    value={current}
                    onChange={(e) => {
                      setCurrent(e.target.value);
                      setPassError("");
                    }}
                  />
                </Field>
                <Field
                  label='New password'
                  hint={`At least ${MIN_PASSWORD} characters.`}
                >
                  <input
                    className={ui.input}
                    type={show ? "text" : "password"}
                    autoComplete='new-password'
                    value={next}
                    aria-invalid={short || undefined}
                    onChange={(e) => {
                      setNext(e.target.value);
                      setPassError("");
                    }}
                  />
                </Field>
                <Field
                  label='New password again'
                  hint={differ ? "These don't match yet." : undefined}
                >
                  <input
                    className={ui.input}
                    type={show ? "text" : "password"}
                    autoComplete='new-password'
                    value={again}
                    aria-invalid={differ || undefined}
                    onChange={(e) => {
                      setAgain(e.target.value);
                      setPassError("");
                    }}
                  />
                </Field>
                <label className={styles.showPass}>
                  <input
                    type='checkbox'
                    checked={show}
                    onChange={(e) => setShow(e.target.checked)}
                  />
                  Show passwords
                </label>
              </div>
            ) : (
              <>
                <p className={ui.muted}>
                  We emailed a 6-digit code to{" "}
                  <span className={ui.strong}>{account.email}</span>. Enter it
                  here to change your password.
                </p>
                {codeField(passCode, setPassCode, "Code")}
              </>
            )}
            {passError && (
              <p className={ui.formError} role='alert'>
                {passError}
              </p>
            )}
            <div className={ui.btnRow} style={{ marginTop: "1.2rem" }}>
              {passStep === "typing" ? (
                <button
                  type='button'
                  className={ui.btn}
                  disabled={!passReady || passBusy}
                  onClick={sendPassCode}
                >
                  {passBusy ? "Checking…" : "Email me a code"}
                </button>
              ) : (
                <>
                  <button
                    type='button'
                    className={ui.btn}
                    disabled={passCode.length !== 6 || passBusy}
                    onClick={confirmPass}
                  >
                    {passBusy ? "Changing…" : "Change password"}
                  </button>
                  <button
                    type='button'
                    className={`${ui.btn} ${ui.ghost}`}
                    disabled={passBusy}
                    onClick={sendPassCode}
                  >
                    Send a new code
                  </button>
                </>
              )}
              <button
                type='button'
                className={`${ui.btn} ${ui.ghost}`}
                onClick={cancelPass}
              >
                Never mind
              </button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
