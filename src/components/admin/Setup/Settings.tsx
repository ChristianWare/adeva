"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { roleLabel, type AdminUser } from "@/lib/admin/auth";
import type { ReminderSettings as Reminders } from "@/lib/reminders";
import { useAdmin } from "../store";
import { Card, PageHead, Toggle } from "../ui";
import ui from "../ui.module.css";
import styles from "./Setup.module.css";
import SquareCard from "./SquareCard";
import { AboutCard, BusinessCard, PolicyCard, PrepCard } from "./SiteCards";
import StudioZoomCard from "./StudioZoomCard";
import AccountCard from "./AccountCard";

export default function Settings() {
  const { toast, user } = useAdmin();
  // Which reminder emails go out: saved as soon as a switch is flipped.
  const [remind, setRemind] = useState<Reminders | null>(null);
  const [sending, setSending] = useState(false);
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
      toast("That couldn't be saved. Please try again.", "error");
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
      toast(
        data?.error ?? "The reminders couldn't be sent. Please try again.",
        "error",
      );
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
      <PageHead
        title='Settings'
        sub='Your details, policy and reminders. Each card saves on its own.'
      />

      <div className={ui.half}>
        <div className={ui.stack}>
          <BusinessCard />

          <StudioZoomCard />

          <PolicyCard />

          <PrepCard />

          <AboutCard />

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
                    {u.title && u.role === "owner"
                      ? "Sees everything, to help when you need it."
                      : u.role === "owner"
                        ? "Sees everything."
                        : "Health details stay hidden."}
                  </span>
                </span>
                <span
                  className={`${ui.pill} ${u.role === "owner" && !u.title ? ui.completed : ""}`}
                >
                  {roleLabel(u)}
                </span>
              </div>
            ))}
            <p className={`${ui.hint} ${styles.loginsNote}`}>
              Logins are set up by site support. You can change your own
              password under Your login.
            </p>
          </Card>

          <AccountCard />
        </div>

        <div className={ui.stack}>
          <SquareCard />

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
            <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
              You get an email when someone books online, pays a link, or signs
              their form.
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
        </div>
      </div>
    </div>
  );
}
