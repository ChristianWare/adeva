"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AdminUser } from "@/lib/admin/auth";
import { POLICY } from "@/lib/bookingConfig";
import { CONTACT } from "@/lib/contact";
import type { ReminderSettings as Reminders } from "@/lib/reminders";
import { useAdmin } from "../store";
import { Card, Field, PageHead, Toggle } from "../ui";
import ui from "../ui.module.css";
import styles from "./Setup.module.css";
import SquareCard from "./SquareCard";

const CONNECTIONS = [
  {
    name: "Google Calendar",
    status: "Not connected",
    cls: "",
    note: `Will sync with ${CONTACT.email}: bookings show on your calendar, and your busy times block booking.`,
  },
  {
    name: "Zoom",
    status: "Not connected",
    cls: "",
    note: "Makes a private link for each online Fascia session. Needs a paid Zoom plan, since free meetings end at 40 minutes.",
  },
  {
    name: "Email",
    status: "On",
    cls: "confirmed",
    note: "Confirmations, reminders and reschedule links go out by email.",
  },
  {
    name: "Text messages",
    status: "Waiting on registration",
    cls: "warn",
    note: "Carriers have to approve the business number first, which takes 1 to 3 weeks. Email covers it until then.",
  },
];

export default function Settings() {
  const { toast, user } = useAdmin();
  // Which reminder emails go out: saved as soon as a switch is flipped.
  const [remind, setRemind] = useState<Reminders | null>(null);
  const [sending, setSending] = useState(false);
  const [tell, setTell] = useState({
    booked: true,
    moved: true,
    cancelled: true,
  });
  const [policy, setPolicy] = useState(POLICY);
  // The real logins, from the database. Null until they load.
  const [logins, setLogins] = useState<AdminUser[] | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/admin/reminders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { settings: Reminders } | null) => {
        if (live && data) setRemind(data.settings);
      })
      .catch(() => null);
    return () => {
      live = false;
    };
  }, []);

  const flip = async (key: keyof Reminders, on: boolean) => {
    if (!remind) return;
    const before = remind;
    setRemind({ ...remind, [key]: on });
    const res = await fetch("/api/admin/reminders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: on }),
    }).catch(() => null);
    if (res?.ok) {
      toast(on ? "Reminder turned on" : "Reminder turned off");
    } else {
      setRemind(before);
      toast("That couldn't be saved. Please try again.");
    }
  };

  const sendNow = async () => {
    if (sending) return;
    setSending(true);
    const res = await fetch("/api/admin/reminders", { method: "POST" }).catch(
      () => null,
    );
    const data = (await res?.json().catch(() => null)) as {
      soon?: number;
      tomorrow?: number;
      thankYou?: number;
      failed?: number;
      error?: string;
    } | null;
    setSending(false);
    if (!res?.ok || !data) {
      toast(data?.error ?? "The reminders couldn't be sent. Please try again.");
      return;
    }
    const sent = (data.soon ?? 0) + (data.tomorrow ?? 0) + (data.thankYou ?? 0);
    toast(
      sent === 0 && !data.failed
        ? "Nothing is due today"
        : `${sent} sent${data.failed ? ` · ${data.failed} not sent` : ""}`,
    );
  };

  useEffect(() => {
    let live = true;
    fetch("/api/admin/users", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { users: AdminUser[] } | null) => {
        if (live && data) setLogins(data.users);
      })
      .catch(() => null);
    return () => {
      live = false;
    };
  }, []);

  return (
    <div>
      <PageHead title='Settings' sub='Your details, connections and reminders.'>
        <button
          type='button'
          className={ui.btn}
          onClick={() => toast("Saved for this preview")}
        >
          Save changes
        </button>
      </PageHead>

      <div className={ui.half}>
        <div className={ui.stack}>
          <Card title='Business details'>
            <div className={ui.fields}>
              <Field label='Business name' wide>
                <input className={ui.input} defaultValue='Adeva4Wellness LLC' />
              </Field>
              <Field label='Text line' hint='Texts only. Shown on the site.'>
                <input
                  className={ui.input}
                  defaultValue={CONTACT.phoneDisplay}
                />
              </Field>
              <Field label='Email'>
                <input className={ui.input} defaultValue={CONTACT.email} />
              </Field>
              <Field
                label='Shown on the site'
                hint='The public pages only ever show the area.'
                wide
              >
                <input className={ui.input} defaultValue={CONTACT.area} />
              </Field>
              <Field
                label='Studio address'
                hint='Never on the public pages. It goes out in the booking confirmation.'
                wide
              >
                <input
                  className={ui.input}
                  defaultValue='On file · sent only after booking'
                  readOnly
                />
              </Field>
            </div>
          </Card>

          <Card title='Booking policy'>
            <Field label='Shown before paying, and in every confirmation' wide>
              <textarea
                className={ui.input}
                style={{ minHeight: "14rem" }}
                value={policy}
                onChange={(e) => setPolicy(e.target.value)}
              />
            </Field>
          </Card>

          <Card title='Who can sign in'>
            {(logins ?? [user]).map((u) => (
              <div key={u.username} className={ui.todo}>
                <span className={ui.todoText}>
                  <span className={ui.todoTitle}>
                    {u.name}
                    {u.username === user.username ? " (you)" : ""}
                  </span>
                  <span className={ui.todoNote}>
                    Signs in as {u.username}.{" "}
                    {u.role === "owner"
                      ? "Sees everything."
                      : "Health details stay hidden."}
                  </span>
                </span>
                <span
                  className={`${ui.pill} ${u.role === "owner" ? ui.completed : ""}`}
                >
                  {u.role === "owner" ? "Owner" : "Support"}
                </span>
              </div>
            ))}
            <p className={`${ui.hint} ${styles.loginsNote}`}>
              Logins and passwords are set up by site support.
            </p>
          </Card>
        </div>

        <div className={ui.stack}>
          <SquareCard />

          <Card title='Other connections'>
            {CONNECTIONS.map((c) => (
              <div key={c.name} className={styles.conn}>
                <span className={styles.connName}>{c.name}</span>
                <span className={`${ui.pill} ${c.cls ? ui[c.cls] : ""}`}>
                  {c.status}
                </span>
                <span className={styles.connNote}>{c.note}</span>
              </div>
            ))}
          </Card>

          <Card
            title='Emails'
            action={
              <Link href='/admin/emails' className={ui.link}>
                See every email
              </Link>
            }
          >
            <p className={ui.muted}>
              See each email your clients get (and the ones you get), with
              sample details, and send any of them to your inbox to check how it
              looks.
            </p>
          </Card>

          <Card title='Reminders to clients'>
            <p className={ui.muted} style={{ marginBottom: "0.8rem" }}>
              Sent by email on their own, every morning around 9am.
            </p>
            {remind ? (
              <>
                <Toggle
                  title='3 days before'
                  note='The time, how to prepare, and how to reschedule.'
                  checked={remind.soon}
                  onChange={(on) => flip("soon", on)}
                />
                <Toggle
                  title='The day before'
                  note='The time, the address and parking (or the Zoom link).'
                  checked={remind.tomorrow}
                  onChange={(on) => flip("tomorrow", on)}
                />
                <Toggle
                  title='The day after'
                  note='A thank-you, with a link to book again.'
                  checked={remind.thankYou}
                  onChange={(on) => flip("thankYou", on)}
                />
              </>
            ) : (
              <p className={ui.muted}>Loading…</p>
            )}
            <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
              A reminder 1 hour before comes with text messages, once
              they&apos;re approved.
            </p>
            {user.role === "owner" && (
              <div className={ui.formFoot}>
                <button
                  type='button'
                  className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                  disabled={sending}
                  onClick={sendNow}
                >
                  {sending ? "Sending…" : "Send today's now"}
                </button>
              </div>
            )}
          </Card>

          <Card title='Tell me when'>
            <Toggle
              title='Someone books'
              checked={tell.booked}
              onChange={(on) => setTell({ ...tell, booked: on })}
            />
            <Toggle
              title='Someone reschedules'
              checked={tell.moved}
              onChange={(on) => setTell({ ...tell, moved: on })}
            />
            <Toggle
              title='Someone cancels'
              note='By email for now, and by text once texting is approved.'
              checked={tell.cancelled}
              onChange={(on) => setTell({ ...tell, cancelled: on })}
            />
          </Card>
        </div>
      </div>
    </div>
  );
}
