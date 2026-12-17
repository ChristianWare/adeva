"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AdminUser } from "@/lib/admin/auth";
import { POLICY } from "@/lib/bookingConfig";
import { CONTACT } from "@/lib/contact";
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
  const [remind, setRemind] = useState({ d3: true, d1: true, h1: true });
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
            <Toggle
              title='3 days before'
              checked={remind.d3}
              onChange={(on) => setRemind({ ...remind, d3: on })}
            />
            <Toggle
              title='1 day before'
              checked={remind.d1}
              onChange={(on) => setRemind({ ...remind, d1: on })}
            />
            <Toggle
              title='1 hour before'
              note='Zoom reminders include the link.'
              checked={remind.h1}
              onChange={(on) => setRemind({ ...remind, h1: on })}
            />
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
