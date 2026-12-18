"use client";

import { money, shortDate } from "@/lib/admin/data";
import type { Receipt } from "@/lib/documents";
import Logo from "@/components/shared/Logo/Logo";
import PrintBar from "./PrintBar";
import styles from "./Doc.module.css";
import { useSite } from "@/components/shared/SiteInfo/SiteInfo";

/** A receipt for one booking: every payment on it, whatever the method,
 *  so a client paying by cash or Zelle has one too (card payments also
 *  get Square's own). */
export default function ReceiptDoc({
  r,
  pdf,
  embed,
}: {
  r: Receipt;
  /** Where its PDF downloads from. */
  pdf?: string;
  /** Shown inside the admin's preview: the sheet alone. */
  embed?: boolean;
}) {
  const site = useSite();
  return (
    <main className={`${styles.page} ${embed ? styles.embed : ""}`}>
      <PrintBar pdf={pdf} hidePrint={embed} />
      <article className={styles.sheet}>
        <header className={styles.top}>
          <div>
            <Logo className={styles.logo} />
            <p className={styles.from}>
              Adeva4Wellness LLC
              <br />
              {site.area}
              <br />
              {site.email} · Text {site.phone}
            </p>
          </div>
          <div>
            <h1 className={styles.docTitle}>Receipt</h1>
            <p className={styles.meta}>
              <strong>{r.number}</strong>
              <br />
              Issued {shortDate(r.issued, true)}
            </p>
          </div>
        </header>

        <section className={styles.section}>
          <p className={styles.label}>Billed to</p>
          <p className={styles.text}>
            {r.client.name}
            {r.client.email && (
              <>
                <br />
                <span className={styles.muted}>{r.client.email}</span>
              </>
            )}
          </p>
        </section>

        <section className={styles.section}>
          <p className={styles.label}>Session</p>
          <dl className={styles.dl}>
            <div>
              <dt>Service</dt>
              <dd>{r.session}</dd>
            </div>
            {r.forChild && (
              <div>
                <dt>For</dt>
                <dd>{r.forChild}</dd>
              </div>
            )}
            <div>
              <dt>Date</dt>
              <dd>{r.when} (Arizona time)</dd>
            </div>
            <div>
              <dt>Where</dt>
              <dd>{r.location}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{r.status}</dd>
            </div>
            {r.discount && (
              <div>
                <dt>Discount ({r.discount.code})</dt>
                <dd>
                  −{money(r.discount.amount)} (usually{" "}
                  {money(r.price + r.discount.amount)})
                </dd>
              </div>
            )}
            <div>
              <dt>Session price</dt>
              <dd>{money(r.price)}</dd>
            </div>
          </dl>
        </section>

        <section className={styles.section}>
          <p className={styles.label}>Payments</p>
          {r.payments.length === 0 ? (
            <p className={styles.muted}>No payments yet.</p>
          ) : (
            <table className={styles.lines}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>For</th>
                  <th>Paid by</th>
                  <th className={styles.num}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {r.payments.map((p) => (
                  <tr key={p.label}>
                    <td>{shortDate(p.on, true)}</td>
                    <td>{p.label}</td>
                    <td>{p.method}</td>
                    <td className={styles.num}>{money(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className={styles.totals}>
            <div>
              <span>Session price</span>
              <span>{money(r.price)}</span>
            </div>
            <div className={styles.total}>
              <span>Total paid</span>
              <span>{money(r.paid)}</span>
            </div>
            {r.due > 0 && (
              <div>
                <span>Due at your visit</span>
                <span>{money(r.due)}</span>
              </div>
            )}
          </div>
          {r.testMode && (
            <span className={styles.tag}>
              Test booking: no real money moved
            </span>
          )}
        </section>

        <footer className={styles.foot}>
          Thank you. Card payments also have a receipt from Square.
          Adeva4Wellness offers wellness support, not medical care. Results are
          based on each individual.
        </footer>
      </article>
    </main>
  );
}
