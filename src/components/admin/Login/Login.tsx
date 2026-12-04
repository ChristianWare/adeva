"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import Logo from "@/components/shared/Logo/Logo";
import {
  PREVIEW_USERS,
  checkLogin,
  parseUser,
  readUser,
  signIn,
  subscribeUser,
} from "@/lib/admin/auth";
import { IconEye, IconLock } from "../icons";
import { useAppPage } from "../useAppPage";
import styles from "./Login.module.css";

export default function Login() {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribeUser, readUser, () => undefined);
  const signedIn = Boolean(parseUser(raw));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  useAppPage();

  // Already signed in: straight to the admin.
  useEffect(() => {
    if (signedIn) router.replace("/admin");
  }, [signedIn, router]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const user = checkLogin(username, password);
    if (!user) {
      setError("That username and password don't match. Try again.");
      return;
    }
    signIn(user);
  };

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
            <h1 className={styles.title}>Welcome back</h1>
            <p className={styles.lead}>
              Sign in to see your bookings, clients and events.
            </p>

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
                <span className={styles.label}>Password</span>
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
                disabled={!username || !password}
              >
                Sign in
              </button>
            </form>

            <div className={styles.preview}>
              <p className={styles.previewHead}>
                <span className={styles.tag}>Preview</span>
                Sample sign-ins. Tap one to fill it in.
              </p>
              {PREVIEW_USERS.map((u) => (
                <button
                  key={u.username}
                  type='button'
                  className={styles.sample}
                  onClick={() => {
                    setUsername(u.username);
                    setPassword(u.password);
                    setError("");
                  }}
                >
                  <span className={styles.sampleWho}>
                    <code>{u.username}</code>
                    <code>{u.password}</code>
                  </span>
                  <span className={styles.sampleAbout}>{u.about}</span>
                </button>
              ))}
            </div>
          </div>

          <Link href='/' className={styles.back}>
            Back to the site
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
