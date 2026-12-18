"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PAY_METHODS,
  byWhen,
  dueNow,
  money,
  paymentsFrom,
  sessionShort,
  shortDate,
  type Payment,
} from "@/lib/admin/data";
import DataTable, { type Column } from "../DataTable/DataTable";
import tbl from "../DataTable/DataTable.module.css";
import { IconDownload } from "../icons";
import { useAdmin } from "../store";
import { Card, PageHead } from "../ui";
import ui from "../ui.module.css";
import styles from "./Payments.module.css";

const monthLabel = (ym: string) =>
  new Date(`${ym}-15T12:00:00-07:00`).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

export default function Payments() {
  const { bookings, deletedBookings, client, today, now, ticketPayments } =
    useAdmin();
  // Bookings in Trash count too: the money came in all the same. (Once
  // deleted for good, their payments come with the tickets, kept.)
  const all = [
    ...paymentsFrom([...bookings, ...deletedBookings]),
    ...ticketPayments,
  ].sort((a, z) => z.on.localeCompare(a.on));
  const months = [...new Set(all.map((p) => p.on.slice(0, 7)))]
    .sort()
    .reverse();
  const [month, setMonth] = useState(today.slice(0, 7));

  const list = all.filter((p) => p.on.startsWith(month));
  const total = list.reduce((s, p) => s + p.amount, 0);
  const online = list.filter((p) => p.online).reduce((s, p) => s + p.amount, 0);
  const atVisit = total - online;
  const unpaid = bookings.filter((b) => dueNow(b, now) > 0).sort(byWhen);
  const stillOwed = unpaid.reduce((s, b) => s + dueNow(b, now), 0);
  const byMethod = PAY_METHODS.map((m) => ({
    m,
    sum: list.filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0),
  }));

  const bookingOf = (id: string) =>
    bookings.find((b) => b.id === id) ??
    deletedBookings.find((b) => b.id === id);
  const nameOf = (p: Payment) =>
    p.kept
      ? p.kept.name
      : p.ticket
        ? p.ticket.name
        : (client(p.clientId)?.name ?? "Client");

  const columns: Column<Payment>[] = [
    {
      key: "date",
      label: "Date",
      width: "7rem",
      phoneOrder: 3,
      sort: (p) => p.on,
      firstDir: "desc",
      cell: (p) => shortDate(p.on),
    },
    {
      key: "client",
      label: "Client",
      width: "minmax(0, 1.1fr)",
      phoneOrder: 1,
      sort: (p) => nameOf(p).toLowerCase(),
      cell: (p) =>
        p.kept ? (
          <span className={tbl.two}>
            {p.kept.name}
            <small>Deleted</small>
          </span>
        ) : p.ticket ? (
          <Link href='/admin/events'>{p.ticket.name}</Link>
        ) : (
          <Link href={`/admin/bookings/${p.bookingId}`}>{nameOf(p)}</Link>
        ),
    },
    {
      key: "for",
      label: "For",
      width: "minmax(0, 1.5fr)",
      phone: "main",
      phoneOrder: 5,
      sort: (p) => p.kind,
      cell: (p) => {
        const b = p.ticket ? undefined : bookingOf(p.bookingId);
        return (
          <span className={tbl.two}>
            {p.kind}
            <small>
              {p.kept
                ? p.kept.what
                : p.ticket
                  ? `${p.ticket.quantity} × ${p.ticket.title}`
                  : b && sessionShort(b.sessionId)}
            </small>
          </span>
        );
      },
    },
    {
      key: "how",
      label: "How",
      width: "minmax(0, 1fr)",
      phoneOrder: 4,
      phoneEnd: true,
      sort: (p) => p.method,
      cell: (p) => `${p.method}${p.online ? " · Square" : ""}`,
    },
    {
      key: "amount",
      label: "Amount",
      width: "7rem",
      align: "right",
      phoneOrder: 2,
      phoneEnd: true,
      sort: (p) => p.amount,
      firstDir: "desc",
      cell: (p) => money(p.amount),
    },
  ];

  return (
    <div>
      <PageHead
        title='Payments'
        sub='Deposits come in online through Square. Balances are marked paid at the visit.'
      >
        <a
          href={`/api/admin/payments/export?period=${month}`}
          className={`${ui.btn} ${ui.ghost}`}
          download
        >
          <IconDownload /> {monthLabel(month).split(" ")[0]} (CSV)
        </a>
        <a
          href={`/api/admin/payments/export?period=${month.slice(0, 4)}`}
          className={ui.btn}
          download
        >
          <IconDownload /> {month.slice(0, 4)} for my accountant
        </a>
      </PageHead>

      <div className={ui.stack}>
        <div className={ui.chips}>
          {(months.includes(month) ? months : [month, ...months]).map((m) => (
            <button
              key={m}
              type='button'
              className={`${ui.chip} ${m === month ? ui.chipOn : ""}`}
              onClick={() => setMonth(m)}
            >
              {monthLabel(m)}
            </button>
          ))}
        </div>

        <div className={ui.tiles}>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Collected</span>
            <span className={ui.tileValue}>{money(total)}</span>
            <span className={ui.tileNote}>{list.length} payments</span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Online</span>
            <span className={ui.tileValue}>{money(online)}</span>
            <span className={ui.tileNote}>
              deposits, Zoom sessions and tickets
            </span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>At the visit</span>
            <span className={ui.tileValue}>{money(atVisit)}</span>
            <span className={ui.tileNote}>balances you marked paid</span>
          </div>
          <div className={ui.tile}>
            <span className={ui.tileLabel}>Still owed</span>
            <span className={ui.tileValue}>{money(stillOwed)}</span>
            <span className={ui.tileNote}>
              from {unpaid.length} past session{unpaid.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <div className={ui.cols}>
          <Card title={`Payments in ${monthLabel(month)}`}>
            <DataTable
              key={month}
              label={`Payments in ${monthLabel(month)}`}
              rows={list}
              columns={columns}
              rowKey={(p) => p.id}
              sort={{ key: "date", dir: "desc" }}
              empty='No payments this month yet.'
              noun={["payment", "payments"]}
            />
          </Card>

          <div className={ui.stack}>
            <Card title='Still owed' count={unpaid.length}>
              {unpaid.length === 0 ? (
                <p className={ui.empty}>Nobody owes a balance.</p>
              ) : (
                unpaid.map((b) => (
                  <div key={b.id} className={ui.todo}>
                    <span className={ui.todoText}>
                      <span className={ui.todoTitle}>
                        {client(b.clientId)?.name} · {money(dueNow(b, now))}
                      </span>
                      <span className={ui.todoNote}>
                        {shortDate(b.day)} · {sessionShort(b.sessionId)}
                      </span>
                    </span>
                    <Link
                      href={`/admin/bookings/${b.id}`}
                      className={`${ui.btn} ${ui.ghost} ${ui.small}`}
                    >
                      Mark paid
                    </Link>
                  </div>
                ))
              )}
            </Card>

            <Card title='How people paid'>
              <div className={styles.methods}>
                {byMethod.map(({ m, sum }) => (
                  <div key={m} className={styles.method}>
                    <span>{m}</span>
                    <span className={styles.bar} aria-hidden='true'>
                      <i
                        style={{ width: `${total ? (sum / total) * 100 : 0}%` }}
                      />
                    </span>
                    <span className={ui.num}>{money(sum)}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
