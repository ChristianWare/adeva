import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import PayForm from "@/components/Documents/PayForm";
import PrintBar from "@/components/Documents/PrintBar";
import styles from "@/components/Documents/Doc.module.css";
import Logo from "@/components/shared/Logo/Logo";
import { money } from "@/lib/admin/data";
import { sessionById } from "@/lib/bookingConfig";
import { formatDay, formatTime } from "@/lib/bookingTimes";
import { db } from "@/lib/db";
import { receiptPath } from "@/lib/receiptKey";
import LoadingLotus from "@/components/shared/LoadingLotus/LoadingLotus";
import { getSite } from "@/lib/siteSettings";

export const metadata: Metadata = {
  title: "Pay for your session | Adeva4Wellness",
  robots: { index: false, follow: false },
};

/** Opened from a link in a text or email, not clicked to from the site:
 *  it can wait for its data rather than show a placeholder first. */
export const instant = false;

/** One made-up link, so the page has a shape to build ahead of time. */
export function generateStaticParams() {
  return [{ token: "preview" }];
}

type Props = { params: Promise<{ token: string }> };

const WHAT: Record<string, string> = {
  deposit: "Your deposit",
  full: "Your session",
  balance: "Your balance",
};

function Note({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className={styles.page}>
      <PrintBar hidePrint />
      <div className={styles.gone}>
        <h1>{title}</h1>
        <p className={styles.muted}>{children}</p>
      </div>
    </main>
  );
}

async function Load({ token }: { token: string }) {
  const site = await getSite();
  await connection();
  const link = await db.paymentLink.findUnique({
    where: { token },
    include: { booking: { include: { client: true } } },
  });
  const textDionna = (
    <>
      Text Dionna at <a href={site.sms}>{site.phone}</a> with any
      questions.
    </>
  );
  if (!link || link.status === "void") {
    return (
      <Note title='This link is no longer active'>
        It may have been replaced by a newer one, or the booking changed.{" "}
        {textDionna}
      </Note>
    );
  }
  const b = link.booking;
  const session = sessionById(b.sessionId);
  if (link.status === "paid") {
    return (
      <Note title='This is already paid'>
        Thank you!{" "}
        <a href={receiptPath(b.id)} className={styles.inlineLink}>
          View or print your receipt
        </a>
        . {textDionna}
      </Note>
    );
  }
  const first = b.client.name.trim().split(/\s+/)[0];
  const after = b.price - b.paid - link.amount;

  return (
    <main className={styles.page}>
      <PrintBar hidePrint />
      <article className={`${styles.sheet} ${styles.narrow}`}>
        <header>
          <Logo className={styles.logo} />
          <p className={styles.label} style={{ marginTop: "3.2rem" }}>
            {WHAT[link.kind] ?? "Your payment"}
          </p>
          <p className={styles.amountDue}>{money(link.amount)}</p>
          <p className={styles.text} style={{ marginTop: "1.2rem" }}>
            Hi {first}, this is a secure page to pay for your session with
            Dionna.
          </p>
        </header>

        <section className={styles.section}>
          <dl className={styles.dl}>
            <div>
              <dt>Session</dt>
              <dd>
                {session ? `${session.group}: ${session.name}` : "Session"}
              </dd>
            </div>
            <div>
              <dt>When</dt>
              <dd>
                {formatDay(b.day, true)} at {formatTime(b.start)} (Arizona time)
              </dd>
            </div>
            <div>
              <dt>Where</dt>
              <dd>
                {b.location === "zoom"
                  ? "Online, on Zoom"
                  : `${site.area} (the address is in your confirmation)`}
              </dd>
            </div>
            <div>
              <dt>Session price</dt>
              <dd>{money(b.price)}</dd>
            </div>
            {b.paid > 0 && (
              <div>
                <dt>Already paid</dt>
                <dd>{money(b.paid)}</dd>
              </div>
            )}
            <div>
              <dt>{after > 0 ? "At your visit" : "After this"}</dt>
              <dd>
                {after > 0
                  ? `${money(after)} by card, cash, Zelle or HSA/FSA card`
                  : "Nothing left to pay"}
              </dd>
            </div>
          </dl>
        </section>

        <section className={styles.section}>
          <p className={styles.label}>Card</p>
          <PayForm
            token={token}
            amount={link.amount}
            contact={{
              name: b.client.name,
              email: b.client.email ?? "",
              phone: b.client.phone,
            }}
            receiptPath={receiptPath(b.id)}
          />
        </section>

        <footer className={styles.foot}>
          Adeva4Wellness LLC · {site.email} · Text {site.phone}.
          Wellness support, not medical care. Results are based on each
          individual.
        </footer>
      </article>
    </main>
  );
}

export default async function PayPage({ params }: Props) {
  const { token } = await params;
  return (
    <Suspense fallback={<LoadingLotus />}>
      <Load token={token} />
    </Suspense>
  );
}
