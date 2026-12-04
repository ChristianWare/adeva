"use client";

import Link from "next/link";
import { useState } from "react";
import { byWhen, flagsOf, shortDate } from "@/lib/admin/data";
import { IconFlag, IconPlus, IconSearch } from "../icons";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Clients.module.css";

export default function ClientsList() {
  const admin = useAdmin();
  const { clients, bookings, today } = admin;
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [hadFirst, setHadFirst] = useState(true);

  const needle = q.trim().toLowerCase();
  const rows = clients
    .filter((c) =>
      `${c.name} ${c.child?.name ?? ""} ${c.email} ${c.phone}`
        .toLowerCase()
        .includes(needle),
    )
    .sort((a, z) => a.name.localeCompare(z.name))
    .map((c) => {
      const mine = bookings.filter((b) => b.clientId === c.id).sort(byWhen);
      const done = mine.filter((b) => b.status === "completed");
      const next = mine.find((b) => b.status === "confirmed" && b.day >= today);
      return { c, visits: done.length, last: done.at(-1), next };
    });

  const save = () => {
    if (!name.trim() || !phone.trim()) return;
    admin.addClient({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || "No email yet",
      since: today,
      goals: [],
      conditions: [],
      alsoListed: [],
      priorFirstSession: hadFirst,
    });
    admin.toast("Client added");
    setAdding(false);
    setName("");
    setPhone("");
    setEmail("");
  };

  return (
    <div>
      <PageHead
        title='Clients'
        sub={`${clients.length} people, with their visits and forms.`}
      >
        <button
          type='button'
          className={ui.btn}
          onClick={() => setAdding((v) => !v)}
        >
          <IconPlus /> Add client
        </button>
      </PageHead>

      <div className={ui.stack}>
        {adding && (
          <Card title='Add a client'>
            <div className={`${ui.fields} ${ui.fields3}`}>
              <Field label='Full name'>
                <input
                  className={ui.input}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete='off'
                />
              </Field>
              <Field label='Mobile phone'>
                <input
                  className={ui.input}
                  type='tel'
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete='off'
                />
              </Field>
              <Field label='Email (optional)'>
                <input
                  className={ui.input}
                  type='email'
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete='off'
                />
              </Field>
              <label className={`${ui.toggle} ${ui.wide}`}>
                <span className={ui.toggleText}>
                  Has already had a first session
                  <small>
                    For the clients you see today. It lets them book Biomagnetic
                    follow-ups online.
                  </small>
                </span>
                <input
                  type='checkbox'
                  checked={hadFirst}
                  onChange={(e) => setHadFirst(e.target.checked)}
                />
                <span className={ui.switch} aria-hidden='true' />
              </label>
            </div>
            <div className={ui.formFoot}>
              <div className={ui.btnRow}>
                <button
                  type='button'
                  className={ui.btn}
                  disabled={!name.trim() || !phone.trim()}
                  onClick={save}
                >
                  Save client
                </button>
                <button
                  type='button'
                  className={`${ui.btn} ${ui.ghost}`}
                  onClick={() => setAdding(false)}
                >
                  Never mind
                </button>
              </div>
            </div>
          </Card>
        )}

        <div className={ui.bar} style={{ marginBottom: 0 }}>
          <label className={ui.search}>
            <IconSearch />
            <input
              type='search'
              placeholder='Search by name, phone or email'
              aria-label='Search clients'
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        </div>

        <Card>
          <div className={ui.table}>
            <div className={`${ui.tr} ${ui.th} ${styles.cols}`}>
              <span>Client</span>
              <span>Contact</span>
              <span>Last visit</span>
              <span>Next visit</span>
              <span className={ui.num}>Visits</span>
            </div>
            {rows.length === 0 && <p className={ui.empty}>No clients match.</p>}
            {rows.map(({ c, visits, last, next }) => (
              <div key={c.id} className={`${ui.tr} ${styles.cols}`}>
                <span className={styles.name}>
                  <Link href={`/admin/clients/${c.id}`}>{c.name}</Link>
                  {c.child && <small>Parent of {c.child.name}</small>}
                  {flagsOf(c).length > 0 && (
                    <span className={ui.flag}>
                      <IconFlag /> Health note
                    </span>
                  )}
                  {!c.intakeSignedOn && (
                    <span className={`${ui.pill} ${ui.warn}`}>
                      Form not signed
                    </span>
                  )}
                </span>
                <span className={styles.contact}>
                  {c.phone}
                  <small>{c.email}</small>
                </span>
                <span data-label='Last visit'>
                  {last ? shortDate(last.day) : "None yet"}
                </span>
                <span data-label='Next visit'>
                  {next ? shortDate(next.day) : "Not booked"}
                </span>
                <span className={ui.num} data-label='Visits'>
                  {visits}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
