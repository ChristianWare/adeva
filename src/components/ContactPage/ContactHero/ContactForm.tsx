"use client";

import { useState } from "react";
import Button from "@/components/shared/Button/Button";
import { GOALS, track } from "@/lib/analyticsEvents";
import { CONTACT_TOPICS as TOPICS } from "@/lib/contactTopics";
import styles from "./ContactHero.module.css";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";
import { typePhone } from "@/lib/phoneInput";

/** The message form: it emails the message to Dionna (api/contact), and
 *  she replies by email. If it can't be sent, it says so and points to
 *  a text or an email instead. */
export default function ContactForm() {
  const site = useSite();
  const [sent, setSent] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const form = new FormData(e.currentTarget);
    const field = (k: string) => String(form.get(k) ?? "").trim();
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: field("name"),
          email: field("email"),
          phone: field("phone"),
          topic: field("topic"),
          message: field("message"),
          website: field("website"),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) {
        setError(
          data?.error ??
            "Your message couldn't be sent just now. Please text or email Dionna instead.",
        );
      } else {
        track(GOALS.contactSent);
        setSent(field("name").split(" ")[0] || "there");
      }
    } catch {
      setError(
        "Couldn't reach the site. Check your connection, or text or email Dionna instead.",
      );
    }
    setSending(false);
  }

  return (
    <div className={styles.card}>
      {sent ? (
        <div className={styles.done} role='status'>
          <h2 className={styles.cardTitle}>Thank you, {sent}.</h2>
          <p className={styles.doneText}>
            Your message is on its way to Dionna. She&apos;ll reply by email.
            Need her sooner? Send a text.
          </p>
          <div className={styles.doneActions}>
            <Button href={site.sms} text={`Text ${site.phone}`} />
          </div>
          <button
            type='button'
            className={styles.reset}
            onClick={() => setSent(null)}
          >
            Send another message
          </button>
        </div>
      ) : (
        <form className={styles.form} onSubmit={onSubmit}>
          <h2 className={styles.cardTitle}>Send a message</h2>

          <div className={styles.pair}>
            <label className={styles.field}>
              <span className={styles.label}>Full name</span>
              <input
                className={styles.input}
                name='name'
                autoComplete='name'
                placeholder='Full name'
                required
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Phone</span>
              <input
                className={styles.input}
                name='phone'
                type='tel'
                inputMode='tel'
                autoComplete='tel'
                placeholder='(602) 555-5555'
                onChange={(e) => {
                  e.currentTarget.value = typePhone(e.currentTarget.value);
                }}
              />
            </label>
          </div>

          <label className={styles.field}>
            <span className={styles.label}>Email</span>
            <input
              className={styles.input}
              name='email'
              type='email'
              autoComplete='email'
              placeholder='Email'
              required
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>I&apos;m interested in</span>
            <select
              className={`${styles.input} ${styles.select}`}
              name='topic'
              defaultValue=''
            >
              <option value='' disabled>
                Select a session or event
              </option>
              {TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Message</span>
            <textarea
              className={`${styles.input} ${styles.textarea}`}
              name='message'
              placeholder='Hi Dionna, I would like to…'
              rows={4}
              required
            />
          </label>

          {/* Left empty by people; bots fill it in. */}
          <input
            name='website'
            tabIndex={-1}
            autoComplete='off'
            aria-hidden='true'
            className={styles.trap}
          />

          {error && (
            <div className={styles.sendError} role='alert'>
              <p>{error}</p>
              <p>
                <a href={site.sms}>Text {site.phone}</a> ·{" "}
                <a href={`mailto:${site.email}`}>Email Dionna</a>
              </p>
            </div>
          )}

          <button type='submit' className={styles.submit} disabled={sending}>
            {sending ? "Sending…" : "Send message"}
          </button>

          <p className={styles.fine}>
            Your details are only used to reply to you. For a medical emergency,
            call 911.
          </p>
        </form>
      )}
    </div>
  );
}
