"use client";

import Link from "next/link";
import { useState } from "react";
import {
  PAY_METHODS,
  byWhen,
  money,
  owed,
  paymentsFrom,
  sessionShort,
  shortDate,
} from "@/lib/admin/data";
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
  const { bookings, client, today, ticketPayments } = useAdmin();
  const all = [...paymentsFrom(bookings), ...ticketPayments].sort((a, z) =>
    z.on.localeCompare(a.on),
  );
  const months = [...new Set(all.map((p) => p.on.slice(0, 7)))]
    .sort()
    .reverse();
  const [month, setMonth] = useState(today.slice(0, 7));

  const list = all.filter((p) => p.on.startsWith(month));
  const total = list.reduce((s, p) => s + p.amount, 0);
  const online = list.filter((p) => p.online).reduce((s, p) => s + p.amount, 0);
  const atVisit = total - online;
  const unpaid = bookings
    .filter((b) => b.status === "completed" && owed(b) > 0)
    .sort(byWhen);
  const stillOwed = unpaid.reduce((s, b) => s + owed(b), 0);
  const byMethod = PAY_METHODS.map((m) => ({
    m,
    sum: list.filter((p) => p.method === m).reduce((s, p) => s + p.amount, 0),
  }));

  const bookingOf = (id: string) => bookings.find((b) => b.id === id);

  return (
    <div>
      <PageHead
        title='Payments'
        sub='Deposits come in online through Square. Balances are marked paid at the visit.'
      />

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
              {unpaid.length} finished session{unpaid.length === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <div className={ui.cols}>
          <Card title={`Payments in ${monthLabel(month)}`}>
            {list.length === 0 ? (
              <p className={ui.empty}>No payments this month yet.</p>
            ) : (
              <div className={ui.table}>
                <div className={`${ui.tr} ${ui.th} ${styles.cols}`}>
                  <span>Date</span>
                  <span>Client</span>
                  <span>For</span>
                  <span>How</span>
                  <span className={ui.num}>Amount</span>
                </div>
                {list.map((p) => {
                  if (p.ticket) {
                    return (
                      <div key={p.id} className={`${ui.tr} ${styles.cols}`}>
                        <span>{shortDate(p.on)}</span>
                        <Link href='/admin/events'>{p.ticket.name}</Link>
                        <span className={styles.what}>
                          Tickets
                          <small>
                            {p.ticket.quantity} × {p.ticket.title}
                          </small>
                        </span>
                        <span>Card · Square</span>
                        <span className={ui.num}>{money(p.amount)}</span>
                      </div>
                    );
                  }
                  const b = bookingOf(p.bookingId);
                  return (
                    <div key={p.id} className={`${ui.tr} ${styles.cols}`}>
                      <span>{shortDate(p.on)}</span>
                      <Link href={`/admin/bookings/${p.bookingId}`}>
                        {client(p.clientId)?.name}
                      </Link>
                      <span className={styles.what}>
                        {p.kind}
                        <small>{b && sessionShort(b.sessionId)}</small>
                      </span>
                      <span>
                        {p.method}
                        {p.online ? " · Square" : ""}
                      </span>
                      <span className={ui.num}>{money(p.amount)}</span>
                    </div>
                  );
                })}
              </div>
            )}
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
                        {client(b.clientId)?.name} · {money(owed(b))}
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
