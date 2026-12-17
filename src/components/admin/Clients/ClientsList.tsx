"use client";

import Link from "next/link";
import { useState } from "react";
import {
  byWhen,
  flagsOf,
  isDone,
  shortDate,
  type AdminBooking,
  type Client,
} from "@/lib/admin/data";
import DataTable, { type Column } from "../DataTable/DataTable";
import { IconFlag, IconPlus, IconSearch } from "../icons";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Clients.module.css";

export default function ClientsList() {
  const admin = useAdmin();
  const { clients, bookings, today, now } = admin;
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
    .map((c) => {
      const mine = bookings.filter((b) => b.clientId === c.id).sort(byWhen);
      const done = mine.filter((b) => isDone(b, now));
      const next = mine.find(
        (b) => b.status === "confirmed" && b.day >= today && !isDone(b, now),
      );
      return { c, visits: done.length, last: done.at(-1), next };
    });

  type Row = {
    c: Client;
    visits: number;
    last?: AdminBooking;
    next?: AdminBooking;
  };
  const columns: Column<Row>[] = [
    {
      key: "client",
      label: "Client",
      width: "minmax(0, 1.5fr)",
      phone: "main",
      sort: ({ c }) => c.name.toLowerCase(),
      cell: ({ c }) => (
        <span className={styles.name}>
          <Link href={`/admin/clients/${c.id}`}>{c.name}</Link>
          {c.child && <small>Parent of {c.child.name}</small>}
          {flagsOf(c).length > 0 && (
            <span className={ui.flag}>
              <IconFlag /> Health note
            </span>
          )}
          {!c.intakeSignedOn && (
            <span className={`${ui.pill} ${ui.warn}`}>Form not signed</span>
          )}
        </span>
      ),
    },
    {
      key: "contact",
      label: "Contact",
      width: "minmax(0, 1.4fr)",
      phone: "main",
      sort: ({ c }) => c.phone,
      cell: ({ c }) => (
        <span className={styles.contact}>
          {c.phone}
          <small>{c.email}</small>
        </span>
      ),
    },
    {
      key: "last",
      label: "Last visit",
      width: "minmax(0, 0.8fr)",
      phoneLabel: true,
      sort: ({ last }) => last?.day ?? "",
      firstDir: "desc",
      cell: ({ last }) => (last ? shortDate(last.day) : "None yet"),
    },
    {
      key: "next",
      label: "Next visit",
      width: "minmax(0, 0.8fr)",
      phoneLabel: true,
      // Not booked sorts last.
      sort: ({ next }) => next?.day ?? "9999",
      cell: ({ next }) => (next ? shortDate(next.day) : "Not booked"),
    },
    {
      key: "visits",
      label: "Visits",
      width: "6rem",
      align: "right",
      phoneLabel: true,
      sort: ({ visits }) => visits,
      firstDir: "desc",
      cell: ({ visits }) => visits,
    },
  ];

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
          <DataTable
            label='Clients'
            rows={rows}
            columns={columns}
            rowKey={({ c }) => c.id}
            rowHref={({ c }) => `/admin/clients/${c.id}`}
            sort={{ key: "client", dir: "asc" }}
            resetKey={needle}
            empty='No clients match.'
            noun={["client", "clients"]}
          />
        </Card>
      </div>
    </div>
  );
}
