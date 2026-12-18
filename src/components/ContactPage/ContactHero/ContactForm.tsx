"use client";

import { useState } from "react";
import Button from "@/components/shared/Button/Button";
import styles from "./ContactHero.module.css";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";

const TOPICS = [
  "Biomagnetic Adjustment Therapy",
  "Human Garage Fascia Maneuvers",
  "Emotional Trauma Release",
  "Babies & Children",
  "Herbal support",
  "Classes & workshops",
  "Advanced Practitioner Training",
  "Something else",
];

/** The message form. It isn't connected yet (it will send through Resend
 *  later), so on submit it checks the fields and then points people to
 *  text or email instead of pretending the message went out. */
export default function ContactForm() {
  const site = useSite();
  const [sent, setSent] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get("name");
    setSent(
      String(name ?? "")
        .trim()
        .split(" ")[0] || "there",
    );
  }

  return (
    <div className={styles.card}>
      {sent ? (
        <div className={styles.done} role='status'>
          <h2 className={styles.cardTitle}>Thank you, {sent}.</h2>
          <p className={styles.doneText}>
            Online messages are almost ready. Until then, the quickest way to
            reach Dionna is a text or an email.
          </p>
          <div className={styles.doneActions}>
            <Button href={site.sms} text={`Text ${site.phone}`} />
            <Button
              href={`mailto:${site.email}`}
              text='Email Dionna'
              variant='outline'
            />
          </div>
          <button
            type='button'
            className={styles.reset}
            onClick={() => setSent(null)}
          >
            Back to the form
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
                autoComplete='tel'
                placeholder='Phone'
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

          <button type='submit' className={styles.submit}>
            Send message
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
