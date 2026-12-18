"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import Logo from "@/components/shared/Logo/Logo";
import { IconEye, IconLock } from "../icons";
import { useAppPage } from "../useAppPage";
import styles from "./Login.module.css";

/** The admin's sign-in page. The username and password are checked on the
 *  server; a wrong guess gets the same answer whether or not the username
 *  exists, and five wrong tries lock that username for 15 minutes. */
export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useAppPage();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (response.ok) {
        // A full page load on purpose, so the admin starts fresh with the
        // new cookie and nothing from an earlier visit.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/admin");
        return;
      }
      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      setError(data?.error ?? "Signing in isn't working right now.");
    } catch {
      setError("Couldn't reach the site. Check your connection and try again.");
    }
    setBusy(false);
  };

  return (
    <LoginFrame
      title='Welcome back'
      lead='Sign in to see your bookings, clients and events.'
    >
            <form className={styles.form} onSubmit={submit} noValidate>
              <label className={styles.field}>
                <span className={styles.label}>Username</span>
                <input
                  className={styles.input}
                  name='username'
                  autoComplete='username'
                  autoCapitalize='none'
                  spellCheck={false}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError("");
                  }}
                />
              </label>
              <label className={styles.field}>
                <span className={styles.labelRow}>
                  <span className={styles.label}>Password</span>
                  <Link href='/login/forgot' className={styles.forgot}>
                    Forgot password?
                  </Link>
                </span>
                <span className={styles.passWrap}>
                  <input
                    className={styles.input}
                    name='password'
                    type={show ? "text" : "password"}
                    autoComplete='current-password'
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
                  />
                  <button
                    type='button'
                    className={styles.eye}
                    aria-label={show ? "Hide password" : "Show password"}
                    aria-pressed={show}
                    onClick={() => setShow((v) => !v)}
                  >
                    <IconEye />
                  </button>
                </span>
              </label>

              {error && (
                <p className={styles.error} role='alert'>
                  {error}
                </p>
              )}

              <button
                type='submit'
                className={styles.submit}
                disabled={!username || !password || busy}
              >
                {busy ? "Signing in…" : "Sign in"}
              </button>
            </form>
    </LoginFrame>
  );
}

/** The sign-in pages' frame: the logo, a heading and the photo beside. */
export function LoginFrame({
  title,
  lead,
  back = { href: "/", text: "Back to the site" },
  children,
}: {
  title: string;
  lead: ReactNode;
  back?: { href: string; text: string };
  children: ReactNode;
}) {
  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.formSide}>
          <Link href='/' aria-label='Adeva4Wellness home'>
            <Logo className={styles.logo} />
          </Link>

          <div className={styles.box}>
            <p className={styles.eyebrow}>
              <IconLock /> Admin
            </p>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.lead}>{lead}</p>
            {children}
          </div>

          <Link href={back.href} className={styles.back}>
            {back.text}
          </Link>
        </div>

        <div className={styles.photo}>
          <Image
            src='/images/d12.jpg'
            alt=''
            fill
            preload
            sizes='(max-width: 968px) 0px, 50vw'
          />
          <p className={styles.caption}>Where Earth &amp; Body Connect</p>
        </div>
      </div>
    </main>
  );
}
