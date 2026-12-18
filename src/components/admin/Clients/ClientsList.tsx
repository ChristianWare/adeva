"use client";

import Link from "next/link";
import { useState } from "react";
import {
  byWhen,
  flagsOf,
  isDone,
  listNames,
  money,
  priceOf,
  shortDate,
  type AdminBooking,
  type Client,
} from "@/lib/admin/data";
import ConfirmDialog from "../ConfirmDialog/ConfirmDialog";
import SelectBar from "../Trash/SelectBar";
import DataTable, { type Column } from "../DataTable/DataTable";
import { IconFlag, IconPlus, IconSearch, IconUpload } from "../icons";
import { useAdmin } from "../store";
import { Card, Field, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Clients.module.css";
import ImportClients from "./ImportClients";
import { typePhone } from "@/lib/phoneInput";

export default function ClientsList() {
  const admin = useAdmin();
  const { clients, bookings, today, now } = admin;
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  // Ticked clients, and moving them to Trash (the owner's login only).
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [asking, setAsking] = useState(false);
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState("");
  const chosen = clients.filter((c) => picked.has(c.id));
  const theirs = bookings.filter((b) => picked.has(b.clientId));
  const comingUp = theirs
    .filter((b) => b.status === "confirmed" && !isDone(b, now))
    .sort(byWhen);
  const paidIn = theirs.reduce(
    (sum, b) =>
      sum + b.depositPaid + (b.balance ? priceOf(b) - b.depositPaid : 0),
    0,
  );
  const moveToTrash = async () => {
    setMoving(true);
    setMoveError("");
    const done = await admin.trash({ clients: chosen.map((c) => c.id) });
    setMoving(false);
    if (!done.ok) {
      setMoveError(done.error);
      return;
    }
    setAsking(false);
    setPicked(new Set());
  };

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

  const save = async () => {
    if (!name.trim() || !phone.trim() || saving) return;
    setSaving(true);
    setError("");
    const done = await admin.createClient({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
    });
    setSaving(false);
    if (!done.ok) {
      setError(done.error);
      return;
    }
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
          className={`${ui.btn} ${ui.ghost}`}
          onClick={() => {
            setImporting((v) => !v);
            setAdding(false);
          }}
        >
          <IconUpload /> Import from Square
        </button>
        <button
          type='button'
          className={ui.btn}
          onClick={() => {
            setAdding((v) => !v);
            setImporting(false);
          }}
        >
          <IconPlus /> Add client
        </button>
      </PageHead>

      <div className={ui.stack}>
        {importing && <ImportClients onClose={() => setImporting(false)} />}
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
                  inputMode='tel'
                  placeholder='(602) 555-5555'
                  value={phone}
                  onChange={(e) => setPhone(typePhone(e.target.value))}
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
            </div>
            <p className={ui.muted} style={{ marginTop: "1.2rem" }}>
              For someone you already see. They can book online themselves, and
              you can add a booking for them any time.
            </p>
            {error && (
              <p className={ui.muted} role='alert' style={{ color: "#9b3b2a" }}>
                {error}
              </p>
            )}
            <div className={ui.formFoot}>
              <div className={ui.btnRow}>
                <button
                  type='button'
                  className={ui.btn}
                  disabled={!name.trim() || !phone.trim() || saving}
                  onClick={save}
                >
                  {saving ? "Saving…" : "Save client"}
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

        <SelectBar
          count={chosen.length}
          noun={["client", "clients"]}
          onClear={() => setPicked(new Set())}
        >
          <button
            type='button'
            className={`${ui.btn} ${ui.danger} ${ui.small}`}
            onClick={() => setAsking(true)}
          >
            Delete
          </button>
        </SelectBar>

        <Card>
          <DataTable
            label='Clients'
            rows={rows}
            columns={columns}
            rowKey={({ c }) => c.id}
            rowHref={({ c }) => `/admin/clients/${c.id}`}
            select={
              admin.canSeeHealth
                ? { ids: picked, onChange: setPicked, name: ({ c }) => c.name }
                : undefined
            }
            sort={{ key: "client", dir: "asc" }}
            resetKey={needle}
            empty='No clients match.'
            noun={["client", "clients"]}
          />
        </Card>
      </div>

      {asking && chosen.length > 0 && (
        <ConfirmDialog
          title={
            chosen.length === 1
              ? "Move this client to Trash?"
              : `Move ${chosen.length} clients to Trash?`
          }
          confirm='Move to Trash'
          busyText='Moving…'
          busy={moving}
          error={moveError}
          onConfirm={moveToTrash}
          onCancel={() => {
            setAsking(false);
            setMoveError("");
          }}
        >
          <p>
            <strong>{listNames(chosen.map((c) => c.name))}</strong>{" "}
            {chosen.length === 1 ? "moves" : "move"} to Trash
            {theirs.length > 0
              ? `, with their ${theirs.length === 1 ? "booking" : `${theirs.length} bookings`}`
              : ""}
            . You can restore them from Trash for 30 days, then they&apos;re
            deleted for good.
          </p>
          {comingUp.length > 0 && (
            <p>
              <strong>
                {comingUp.length === 1
                  ? "1 session is still coming up"
                  : `${comingUp.length} sessions are still coming up`}
              </strong>{" "}
              (
              {listNames(
                comingUp.map(
                  (b) =>
                    `${admin.client(b.clientId)?.name.split(" ")[0] ?? "Client"} on ${shortDate(b.day)}`,
                ),
                3,
              )}
              ). {comingUp.length === 1 ? "It isn't" : "They aren't"} cancelled
              or refunded, nobody is emailed, and the{" "}
              {comingUp.length === 1 ? "time opens" : "times open"} up on your
              website.
            </p>
          )}
          {paidIn > 0 && (
            <p>{money(paidIn)} they&apos;ve paid stays in Payments.</p>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
}
