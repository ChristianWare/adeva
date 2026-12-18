"use client";

import Link from "next/link";
import { useState } from "react";
import { useLenis } from "lenis/react";
import Arrow from "@/components/shared/icons/Arrow/Arrow";
import LeaveGuard from "@/components/shared/LeaveGuard/LeaveGuard";
import { formatDate, formatTime } from "@/lib/bookingTimes";
import { celebrate } from "@/lib/celebrate";
import { FORM_NAME } from "@/lib/consent";
import type { FormPage } from "@/lib/forms";
import styles from "@/components/BookPage/BookWizard/BookWizard.module.css";
import IntakeFields, {
  emptyIntake,
  intakeDone,
  toIntakeForm,
  type IntakeValues,
} from "./IntakeFields";
import page from "./IntakeLinkForm.module.css";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";

/** The intake form page a client opens from their email: the same form
 *  as the booking tool, then "Sign and send". */
export default function IntakeLinkForm({
  clientId,
  k,
  bookingId,
  page: info,
  reason,
}: {
  clientId: string;
  k: string;
  bookingId: string | null;
  page: FormPage;
  reason: string;
}) {
  const site = useSite();
  const [v, setV] = useState<IntakeValues>(emptyIntake);
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const lenis = useLenis();
  const first = info.name.trim().split(/\s+/)[0];
  const b = info.booking;
  const started = JSON.stringify(v) !== JSON.stringify(emptyIntake);

  const set = <K extends keyof IntakeValues>(key: K, value: IntakeValues[K]) =>
    setV((prev) => ({ ...prev, [key]: value }));

  const send = async () => {
    if (!intakeDone(v, info.name)) {
      setTried(true);
      setError("Please fill in the parts ringed in red.");
      // Up to the first one still needed, once the rings are drawn.
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(
          `.${styles.inputMissing}, .${styles.missing}`,
        );
        if (!el) return;
        if (lenis) lenis.scrollTo(el, { offset: -140 });
        else el.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/intake/${encodeURIComponent(clientId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ k, b: bookingId, form: toIntakeForm(v) }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(
          data.error ?? "Your form couldn't be saved. Please try again.",
        );
        return;
      }
      setDone(true);
      window.scrollTo({ top: 0 });
      celebrate();
    } catch {
      setError("You seem to be offline. Please check your connection.");
    } finally {
      setSending(false);
    }
  };

  if (done || info.state === "valid") {
    return (
      <main className={page.page}>
        <div className={page.frame}>
          <div className={styles.doneCard}>
            <span className={styles.doneIcon} aria-hidden='true' />
            <h1 className={`h3 ${styles.doneTitle}`}>
              {done ? `Thank you, ${first}.` : `You're all set, ${first}.`}
            </h1>
            <p className={styles.doneLead}>
              {done ? "Your form is signed." : "Your form is already on file."}
            </p>
            <ol className={styles.nextList}>
              {done && info.email && (
                <li>
                  <strong>Check your email.</strong> A copy of your signed form
                  is on its way to {info.email}, as a PDF.
                </li>
              )}
              {b && (
                <li>
                  <strong>See you soon.</strong> Your session is{" "}
                  {formatDate(b.day, true)} at {formatTime(b.time)}.
                </li>
              )}
              <li>
                <strong>Anything to change?</strong> Text Dionna at{" "}
                <a href={site.sms}>{site.phone}</a>.
              </li>
            </ol>
            <div className={styles.doneActions}>
              <Link href='/' className={styles.linkBtn}>
                Back to the site
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className={page.page}>
      <LeaveGuard when={started && !done} />
      <div className={page.frame}>
        <div className={styles.pane}>
          <p className={page.kicker}>Adeva4Wellness</p>
          <h1 className={styles.paneTitle}>{FORM_NAME}</h1>
          <p className={styles.paneLead}>
            Hi {first}, please fill this out before your session. It takes about
            5 minutes, and you only need to do it once a year.
            {reason ? ` ${reason}` : ""}
          </p>

          <dl className={page.summary}>
            {b && (
              <>
                <div>
                  <dt>Session</dt>
                  <dd>{b.session}</dd>
                </div>
                <div>
                  <dt>When</dt>
                  <dd>
                    {formatDate(b.day, true)} at {formatTime(b.time)}
                  </dd>
                </div>
                {b.child && (
                  <div>
                    <dt>For</dt>
                    <dd>{b.child}</dd>
                  </div>
                )}
              </>
            )}
            <div>
              <dt>Signing as</dt>
              <dd>
                {info.name}
                {b?.child ? ", parent or guardian" : ""}
                <span className={page.notYou}>
                  Not you? Text Dionna at{" "}
                  <a href={site.sms}>{site.phone}</a>.
                </span>
              </dd>
            </div>
          </dl>

          <IntakeFields
            v={v}
            set={set}
            signer={info.name}
            forChild={Boolean(b?.child)}
            biomagnetic={Boolean(b?.biomagnetic)}
            tried={tried}
          />

          <div className={styles.nav}>
            <button
              type='button'
              className={styles.primaryBtn}
              onClick={send}
              disabled={sending}
              aria-busy={sending}
            >
              {sending ? "Sending…" : "Sign and send"}
              <span className={styles.btnCircle} aria-hidden='true'>
                <Arrow className={styles.btnArrow} />
              </span>
            </button>
          </div>
          {error && (
            <div className={styles.payError} role='alert'>
              <p>{error}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
